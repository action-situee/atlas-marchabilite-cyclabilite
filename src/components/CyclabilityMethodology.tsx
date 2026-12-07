import { getModeConfig } from '../config/modes';
import './CyclabilityMethodology.css';
import { BINARY_VIEW_COLORS } from '../utils/mapViews.mjs';

export function CyclabilityMethodology() {
  const { mapViews } = getModeConfig('bikeability', 'grandGeneve');
  const balanced = mapViews.find((view) => view.id === 'classic');
  const foundation = mapViews.find((view) => view.id === 'hierarchised');
  const infrastructure = mapViews.find((view) => view.id === 'threshold');

  return (
    <div className="cyclability-methodology">
      <div className="cyclability-method-layout">
        <figure className="cyclability-needs">
          <h4>Oser, pouvoir, vouloir</h4>
          <img src="/images/cyclability-needs.svg" width="420" height="420"
            alt="Pyramide des besoins : oser avec des déplacements sûrs ; pouvoir avec des trajets directs et interconnectés ; vouloir avec des trajets confortables et attractifs." />
          <figcaption>
            Schéma pédagogique reconstitué. Référence du visuel :{' '}
            <a href="https://www.crow.nl/kennisproducten/design-manual-for-bicycle-traffic/" target="_blank" rel="noreferrer">
              CROW, Design Manual for Bicycle Traffic (2016)
            </a>.
          </figcaption>
          <p className="cyclability-needs-note">Les niveaux de cette pyramide ne correspondent pas un à un aux classes de l’indice.</p>
        </figure>

        <div className="cyclability-method-readings">
          <h4>Deux méthodes pour lire l’indice</h4>
          <section aria-label={balanced?.label}>
            <h5>{balanced?.label}</h5>
            <p>{balanced?.description}</p>
          </section>

          <section aria-label={foundation?.label}>
            <h5>{foundation?.label}</h5>
            <p>Le premier niveau est le socle infrastructurel et sécuritaire : les conditions minimales retenues par le modèle pour « oser » circuler à vélo.</p>
            <dl className="cyclability-foundation-steps">
              <div>
                <dt>Socle non atteint</dt>
                <dd>L’attractivité, le confort et les équipements n’entrent pas encore dans le calcul de l’indice.</dd>
              </div>
              <div>
                <dt>Socle atteint</dt>
                <dd>L’attractivité, le confort et les équipements entrent alors dans le calcul.</dd>
              </div>
            </dl>
          </section>

          <section className="cyclability-foundation-reading" aria-label={infrastructure?.label}>
            <h5>{infrastructure?.label} : voir le socle</h5>
            <p>Cette lecture montre uniquement si le socle infrastructure et sécurité est atteint sur chaque tronçon.</p>
            <div className="cyclability-foundation-key">
              <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.met }} />Atteint</span>
              <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.unmet }} />Non atteint</span>
              <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.noData }} />Sans donnée</span>
            </div>
            <p>Le score affiché dans le panneau reste celui de la {foundation?.label}.</p>
          </section>
        </div>
      </div>
      <p className="cyclability-method-limit">Le socle traduit les conditions minimales du modèle. Il ne garantit pas à lui seul la sécurité réelle d’un trajet.</p>
    </div>
  );
}
