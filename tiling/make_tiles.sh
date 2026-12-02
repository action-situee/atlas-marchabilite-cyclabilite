#!/usr/bin/env bash
set -euo pipefail

# Build PMTiles for walkability and bikeability datasets.
# Requires: gdal, tippecanoe, pmtiles (CLI), bash, macOS/Linux.

ROOT_DIR="$(cd "$(dirname "$0")" && cd .. && pwd)"
RAW_DIR="${ATLAS_TILING_RAW_DIR:-$ROOT_DIR/data_raw}"
OUT_DIR="${ATLAS_TILING_OUT_DIR:-$ROOT_DIR/data_tiles}"
PUB_TILES_DIR="${ATLAS_TILING_PUBLIC_TILES_DIR:-$ROOT_DIR/public/tiles}"
PUB_DATA_PERIMETER_DIR="$ROOT_DIR/public/data/perimeter"
TMP_DIR="$OUT_DIR/tmp"

# Optional targeting leaves the other index/territory outputs untouched.
MODE=""
TERRITORY=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --mode|--territory)
      if { [ "$1" = "--mode" ] && [ -n "$MODE" ]; } || { [ "$1" = "--territory" ] && [ -n "$TERRITORY" ]; }; then
        echo "Duplicate option: $1" >&2
        exit 2
      fi
      [ "$#" -ge 2 ] || { echo "Missing value for $1" >&2; exit 2; }
      case "$2" in ""|--*) echo "Missing value for $1" >&2; exit 2 ;; esac
      if [ "$1" = "--mode" ]; then MODE="$2"; else TERRITORY="$2"; fi
      shift 2
      ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done
case "$MODE" in ""|walkability|bikeability) ;; *) echo "Invalid mode: $MODE" >&2; exit 2 ;; esac
case "$TERRITORY" in ""|grandGeneve|cantonGeneve) ;; *) echo "Invalid territory: $TERRITORY" >&2; exit 2 ;; esac
THRESHOLD_ARGS=()
if [ -n "$MODE" ]; then THRESHOLD_ARGS+=(--mode "$MODE"); fi
if [ -n "$TERRITORY" ]; then THRESHOLD_ARGS+=(--territory "$TERRITORY"); fi

selected_dataset() {
  local label="$1"
  if [ -n "$MODE" ] && [[ "$label" != "$MODE/"* ]]; then return 1; fi
  if [ "$TERRITORY" = "grandGeneve" ] && [[ "$label" != */AggloGG* ]]; then return 1; fi
  if [ "$TERRITORY" = "cantonGeneve" ] && [[ "$label" != */CantonGE* ]]; then return 1; fi
  return 0
}

mkdir -p "$OUT_DIR" "$TMP_DIR" "$PUB_TILES_DIR"
if [ -z "$MODE$TERRITORY" ]; then mkdir -p "$PUB_DATA_PERIMETER_DIR"; fi

need() { command -v "$1" >/dev/null 2>&1 || { echo "Error: '$1' is required but not installed."; exit 127; }; }
need ogr2ogr
need tippecanoe
need pmtiles
need node

resolve_input() {
  local preferred="$1"
  local fallback="${2:-}"

  if [ -n "$preferred" ] && [ -f "$RAW_DIR/$preferred" ]; then
    printf '%s\n' "$RAW_DIR/$preferred"
    return 0
  fi

  if [ -n "$fallback" ] && [ -f "$RAW_DIR/$fallback" ]; then
    printf '%s\n' "$RAW_DIR/$fallback"
    return 0
  fi

  return 1
}

build_vector_tiles() {
  local label="$1"
  local input="$2"
  local basename="$3"
  local layer="$4"
  local mbtiles_name="$5"
  local pmtiles_name="$6"
  shift 6

  if ! selected_dataset "$label"; then return 0; fi

  if [ ! -f "$input" ]; then
    if [ -n "$MODE$TERRITORY" ]; then echo "Missing targeted input: $label ($input)" >&2; exit 1; fi
    echo "⚠️  Skipping $label: $input not found"
    return 0
  fi

  local ogr_wgs84="$TMP_DIR/${basename}_wgs84.parquet"
  local ndjson="$TMP_DIR/${basename}.ndjson"
  local mbtiles="$OUT_DIR/$mbtiles_name"
  local pmtiles="$PUB_TILES_DIR/$pmtiles_name"

  echo "➡️  [$label] Reproject to WGS84"
  rm -f "$ogr_wgs84"
  ogr2ogr -f Parquet "$ogr_wgs84" "$input" -t_srs EPSG:4326

  echo "➡️  [$label] Export to NDJSON"
  rm -f "$ndjson"
  ogr2ogr -f GeoJSONSeq "$ndjson" "$ogr_wgs84"

  echo "➡️  [$label] tippecanoe → MBTiles ($mbtiles_name)"
  rm -f "$mbtiles"
  tippecanoe -o "$mbtiles" "$ndjson" -l "$layer" "$@"

  echo "➡️  [$label] pmtiles convert → PMTiles ($pmtiles_name)"
  rm -f "$pmtiles"
  pmtiles convert "$mbtiles" "$pmtiles"
  ls -lh "$mbtiles" "$pmtiles"
  echo "✅ [$label] Tiles ready: $pmtiles"
}

build_carreau_tiles() {
  local label="$1"
  local input="$2"
  local basename="$3"
  local mbtiles_name="$4"
  local pmtiles_name="$5"
  local minzoom="${6:-8}"

  if ! selected_dataset "$label"; then return 0; fi

  if [ ! -f "$input" ]; then
    if [ -n "$MODE$TERRITORY" ]; then echo "Missing targeted input: $label ($input)" >&2; exit 1; fi
    echo "⚠️  Skipping $label: $input not found"
    return 0
  fi

  local -a env_args=("MINZOOM=$minzoom")

  env "${env_args[@]}" \
  INPUT="$input" \
  LAYER="carreau200" \
  NDJSON="$TMP_DIR/${basename}.ndjson" \
  MBTILES="$OUT_DIR/$mbtiles_name" \
  PMTILES="$PUB_TILES_DIR/$pmtiles_name" \
  TILE_LABEL="$label/carreau200" \
  bash "$ROOT_DIR/tiling/make_carreau200_strict.sh"
}

prepare_public_geojson() {
  local label="$1"
  local input="$2"
  local output="$3"

  if [ ! -f "$input" ]; then
    echo "⚠️  Skipping $label: $input not found"
    return 0
  fi

  echo "➡️  [$label] Reproject to public GeoJSON WGS84"
  rm -f "$output"
  ogr2ogr -f GeoJSON "$output" "$input" -t_srs EPSG:4326 -lco RFC7946=YES
  ls -lh "$output"
  echo "✅ [$label] GeoJSON ready: $output"
}

add_provelo_qualification() {
  local geojson="$1"

  if [ ! -f "$geojson" ]; then
    return 0
  fi

  node -e '
const fs = require("fs");
const file = process.argv[1];
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const rustines = new Set(["rue_du_college", "rue_du_rhone"]);
for (const feature of data.features || []) {
  const name = feature.properties && feature.properties.NAME;
  feature.properties = {
    ...feature.properties,
    Qualification: rustines.has(name) ? "rustine d'\''or" : "pneu creuve"
  };
}
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
' "$geojson"
}

WALK_GG_SEG_INPUT="$(resolve_input "walkability/AggloGG/step3_index.parquet" "walkability/step3_index.parquet" || true)"
WALK_GG_CAR_INPUT="$(resolve_input "walkability/AggloGG/step3_aggregated_index_carreau200.parquet" "walkability/step3_aggregated_index_carreau200.parquet" || true)"
WALK_GG_ZT_INPUT="$(resolve_input "walkability/AggloGG/step3_aggregated_index_gg_infra_communal.parquet" "walkability/AggloGG/step3_aggregated_index_girec.parquet" || true)"
WALK_CANTON_SEG_INPUT="$(resolve_input "walkability/CantonGE/step3_index.parquet" || true)"
WALK_CANTON_CAR_INPUT="$(resolve_input "walkability/CantonGE/step3_aggregated_index_carreau200.parquet" || true)"
WALK_CANTON_ZT_INPUT="$(resolve_input "walkability/CantonGE/step3_aggregated_index_girec.parquet" || true)"

BIKE_GG_SEG_INPUT="$(resolve_input "cyclability/AggloGG/step3_index.parquet" "cyclability/step3_index.parquet" || true)"
BIKE_GG_CAR_INPUT="$(resolve_input "cyclability/AggloGG/step3_aggregated_index_carreau200.parquet" "cyclability/step3_aggregated_index_carreau200.parquet" || true)"
BIKE_GG_ZT_INPUT="$(resolve_input "cyclability/AggloGG/step3_aggregated_index_gg_infra_communal.parquet" "cyclability/AggloGG/step3_aggregated_index_girec.parquet" || true)"
BIKE_CANTON_SEG_INPUT="$(resolve_input "cyclability/CantonGE/step3_index.parquet" || true)"
BIKE_CANTON_CAR_INPUT="$(resolve_input "cyclability/CantonGE/step3_aggregated_index_carreau200.parquet" || true)"
BIKE_CANTON_ZT_INPUT="$(resolve_input "cyclability/CantonGE/step3_aggregated_index_gg_infra_communal.parquet" "cyclability/CantonGE/step3_aggregated_index_girec.parquet" || true)"
PERIMETER_INPUT="$(resolve_input "perimeter/CAD_LIMITE_CANTON_SANS_LAC.parquet" "perimeter/CAD_LIMITE_CANTON.parquet" || true)"
PROVELO_INPUT="$(resolve_input "perimeter/points_noirs_provelo.geojson" || true)"

# A targeted run must have all three supports before replacing any output.
require_target_inputs() {
  local label="$1"
  shift
  if [ -z "$MODE$TERRITORY" ] || ! selected_dataset "$label"; then return 0; fi
  local input
  for input in "$@"; do
    if [ -z "$input" ] || [ ! -f "$input" ]; then
      echo "Missing targeted input for $label; all three supports are required" >&2
      exit 1
    fi
  done
}
require_target_inputs "walkability/AggloGG" "$WALK_GG_SEG_INPUT" "$WALK_GG_CAR_INPUT" "$WALK_GG_ZT_INPUT"
require_target_inputs "walkability/CantonGE" "$WALK_CANTON_SEG_INPUT" "$WALK_CANTON_CAR_INPUT" "$WALK_CANTON_ZT_INPUT"
require_target_inputs "bikeability/AggloGG" "$BIKE_GG_SEG_INPUT" "$BIKE_GG_CAR_INPUT" "$BIKE_GG_ZT_INPUT"
require_target_inputs "bikeability/CantonGE" "$BIKE_CANTON_SEG_INPUT" "$BIKE_CANTON_CAR_INPUT" "$BIKE_CANTON_ZT_INPUT"

if [ -z "$MODE$TERRITORY" ]; then
prepare_public_geojson \
  "perimeter/points_noirs_provelo" \
  "$PROVELO_INPUT" \
  "$PUB_DATA_PERIMETER_DIR/points_noirs_provelo.geojson"
add_provelo_qualification "$PUB_DATA_PERIMETER_DIR/points_noirs_provelo.geojson"

fi

build_vector_tiles \
  "walkability/AggloGG/segment" \
  "$WALK_GG_SEG_INPUT" \
  "walk_agglo_segment" \
  "walknet" \
  "walk_agglo_segment.mbtiles" \
  "walk_agglo_segment.pmtiles" \
  -Z8 -z15 \
  --base-zoom=11 \
  --drop-rate=1.1 \
  --maximum-tile-bytes=2000000 \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --no-tile-stats

build_carreau_tiles \
  "walkability/AggloGG" \
  "$WALK_GG_CAR_INPUT" \
  "walk_agglo_carreau200" \
  "walk_agglo_carreau200.mbtiles" \
  "walk_agglo_carreau200.pmtiles"

build_vector_tiles \
  "walkability/AggloGG/infracommunal" \
  "$WALK_GG_ZT_INPUT" \
  "walk_agglo_infracommunal" \
  "zone_trafic" \
  "walk_agglo_infracommunal.mbtiles" \
  "walk_agglo_infracommunal.pmtiles" \
  -Z7 -z13 \
  --no-feature-limit \
  --no-tile-size-limit \
  --no-simplification \
  --no-clipping \
  --no-line-simplification \
  --detect-shared-borders \
  --no-tiny-polygon-reduction \
  --buffer=4 \
  --no-tile-stats

build_vector_tiles \
  "walkability/CantonGE/segment" \
  "$WALK_CANTON_SEG_INPUT" \
  "walk_canton_segment" \
  "walknet" \
  "walk_canton_segment.mbtiles" \
  "walk_canton_segment.pmtiles" \
  -Z8 -z15 \
  --base-zoom=11 \
  --drop-rate=1.1 \
  --maximum-tile-bytes=2000000 \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --no-tile-stats

build_carreau_tiles \
  "walkability/CantonGE" \
  "$WALK_CANTON_CAR_INPUT" \
  "walk_canton_carreau200" \
  "walk_canton_carreau200.mbtiles" \
  "walk_canton_carreau200.pmtiles"

build_vector_tiles \
  "walkability/CantonGE/infracommunal" \
  "$WALK_CANTON_ZT_INPUT" \
  "walk_canton_infracommunal" \
  "zone_trafic" \
  "walk_canton_infracommunal.mbtiles" \
  "walk_canton_infracommunal.pmtiles" \
  -Z7 -z13 \
  --no-feature-limit \
  --no-tile-size-limit \
  --no-simplification \
  --no-clipping \
  --no-line-simplification \
  --detect-shared-borders \
  --no-tiny-polygon-reduction \
  --buffer=4 \
  --no-tile-stats

build_vector_tiles \
  "bikeability/AggloGG/segment" \
  "$BIKE_GG_SEG_INPUT" \
  "bike_agglo_segment" \
  "bikenet" \
  "bike_agglo_segment.mbtiles" \
  "bike_agglo_segment.pmtiles" \
  -Z8 -z15 \
  --base-zoom=11 \
  --drop-rate=1.1 \
  --maximum-tile-bytes=2000000 \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --no-tile-stats

build_carreau_tiles \
  "bikeability/AggloGG" \
  "$BIKE_GG_CAR_INPUT" \
  "bike_agglo_carreau200" \
  "bike_agglo_carreau200.mbtiles" \
  "bike_agglo_carreau200.pmtiles" \
  7

build_vector_tiles \
  "bikeability/AggloGG/infra_communal" \
  "$BIKE_GG_ZT_INPUT" \
  "bike_agglo_infracommunal" \
  "infra_communal" \
  "bike_agglo_infracommunal.mbtiles" \
  "bike_agglo_infracommunal.pmtiles" \
  -Z7 -z13 \
  --no-feature-limit \
  --no-tile-size-limit \
  --no-simplification \
  --no-clipping \
  --no-line-simplification \
  --detect-shared-borders \
  --no-tiny-polygon-reduction \
  --buffer=4 \
  --no-tile-stats

build_vector_tiles \
  "bikeability/CantonGE/segment" \
  "$BIKE_CANTON_SEG_INPUT" \
  "bike_canton_segment" \
  "bikenet" \
  "bike_canton_segment.mbtiles" \
  "bike_canton_segment.pmtiles" \
  -Z8 -z15 \
  --base-zoom=11 \
  --drop-rate=1.1 \
  --maximum-tile-bytes=2000000 \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --no-tile-stats

build_carreau_tiles \
  "bikeability/CantonGE" \
  "$BIKE_CANTON_CAR_INPUT" \
  "bike_canton_carreau200" \
  "bike_canton_carreau200.mbtiles" \
  "bike_canton_carreau200.pmtiles" \
  7

build_vector_tiles \
  "bikeability/CantonGE/infra_communal" \
  "$BIKE_CANTON_ZT_INPUT" \
  "bike_canton_infracommunal" \
  "infra_communal" \
  "bike_canton_infracommunal.mbtiles" \
  "bike_canton_infracommunal.pmtiles" \
  -Z7 -z13 \
  --no-feature-limit \
  --no-tile-size-limit \
  --no-simplification \
  --no-clipping \
  --no-line-simplification \
  --detect-shared-borders \
  --no-tiny-polygon-reduction \
  --buffer=4 \
  --no-tile-stats

build_vector_tiles \
  "perimeter/canton" \
  "$PERIMETER_INPUT" \
  "canton_perimeter" \
  "canton_perimeter" \
  "canton_perimeter.mbtiles" \
  "canton_perimeter.pmtiles" \
  -Z0 -z16 \
  --no-tile-stats

echo "➡️  Precompute attribute thresholds"
if [ -n "$MODE$TERRITORY" ]; then
  node "$ROOT_DIR/tiling/compute_quantiles.js" "${THRESHOLD_ARGS[@]}"
else
  node "$ROOT_DIR/tiling/compute_quantiles.js"
fi

echo "   Dev server will serve PMTiles at /tiles/*.pmtiles"
