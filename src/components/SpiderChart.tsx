import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { getModeTheme, type AtlasMode, type AtlasScores } from '../config/modes';

interface SpiderChartProps {
  attributeData: AtlasScores;
  mode: AtlasMode;
  classOrder: string[];
  hasActiveFeature?: boolean;
}

export function SpiderChart({ attributeData, mode, classOrder, hasActiveFeature = true }: SpiderChartProps) {
  const theme = getModeTheme(mode);
  const data = classOrder.map((className) => {
    const classInfo = attributeData[className] || { average: null, color: '#ccc' };
    return {
      subject: className,
      value: hasActiveFeature ? classInfo.average : 0,
      fullMark: 1,
      color: classInfo.color || '#ccc'
    };
  });
  const hasCompleteProfile = data.every((entry) => typeof entry.value === 'number' && Number.isFinite(entry.value));
  const fiveAxes = classOrder.length > 4;
  const renderClassLabel = ({ x, y, index, payload }: any) => {
    const lowerLabel = fiveAxes && (index === 2 || index === 3);
    const anchor = index === 0 || lowerLabel || (!fiveAxes && index === 2)
      ? 'middle' : index === 1 ? 'start' : 'end';
    return (
      <text x={x} y={y} dy={index === 0 ? 0 : 4} textAnchor={anchor}
        fill={theme.accentDark} fontSize={10} fontFamily="Arial, sans-serif">
        {payload.value}
      </text>
    );
  };

  return (
    <div className="w-full" style={{ height: 190 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} margin={{ top: 24, right: 8, bottom: fiveAxes ? 12 : 24, left: 8 }} outerRadius={fiveAxes ? '98%' : '90%'} startAngle={90} endAngle={-270}>
          <PolarGrid stroke={theme.radarGrid} strokeWidth={1} />
          <PolarAngleAxis
            dataKey="subject"
            tick={renderClassLabel}
            tickLine={false}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 1]}
            tick={{ fill: theme.accentDark, fontSize: 9, fontFamily: 'Arial, sans-serif' }}
            tickCount={6}
            stroke={theme.radarGrid}
            axisLine={false}
          />
          {(!hasActiveFeature || hasCompleteProfile) && <Radar
            name="Score"
            dataKey="value"
            stroke={hasActiveFeature ? theme.accent : theme.radarGrid}
            fill={theme.accent}
            fillOpacity={hasActiveFeature ? 0.18 : 0}
            strokeWidth={2}
            isAnimationActive={false}
          />}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
