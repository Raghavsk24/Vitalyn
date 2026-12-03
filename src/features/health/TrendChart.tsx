/** The only module that loads Recharts; it is loaded on demand. */
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';

export type ChartKind = 'line' | 'bar' | 'stack';

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  /** Tells lines apart without relying on color. */
  dash?: string;
  format: (value: number) => string;
}

export interface TrendChartProps {
  kind: ChartKind;
  series: ChartSeries[];
  points: Record<string, string | number | null>[];
}

export default function TrendChart({ kind, series, points }: TrendChartProps) {
  const config: ChartConfig = Object.fromEntries(
    series.map(({ key, label, color }) => [key, { label, color }]),
  );
  const axes = (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
      <YAxis
        width={44}
        tickLine={false}
        axisLine={false}
        tickFormatter={(value: number) => value.toLocaleString('en-US')}
        domain={kind === 'line' ? ['auto', 'auto'] : [0, 'auto']}
      />
      <ChartTooltip
        content={
          <ChartTooltipContent
            formatter={(value, name) => {
              const item = series.find((candidate) => candidate.key === name);
              return item ? `${item.label}: ${item.format(Number(value))}` : String(value);
            }}
          />
        }
      />
      {series.length > 1 && <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />}
    </>
  );
  // The keyboard layer is off: the chart is hidden from screen readers, which
  // get the summary and table instead, so nothing inside it may take focus.
  const shared = { data: points, accessibilityLayer: false, margin: { top: 4, right: 4 } };
  return (
    <ChartContainer config={config} className="aspect-auto h-48 w-full min-w-0">
      {kind === 'line' ? (
        <LineChart {...shared}>
          {axes}
          {series.map((item) => (
            <Line
              key={item.key}
              dataKey={item.key}
              stroke={item.color}
              strokeDasharray={item.dash}
              strokeWidth={2}
              // With gaps, a reading between two missing days has no line: show it as a dot.
              dot={
                points.some((point) => point[item.key] === null)
                  ? { r: 2, fill: item.color, strokeWidth: 0 }
                  : false
              }
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      ) : (
        <BarChart {...shared} barCategoryGap={2}>
          {axes}
          {series.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              fill={item.color}
              stackId={kind === 'stack' ? 'stack' : undefined}
              stroke="var(--card)"
              strokeWidth={kind === 'stack' ? 1 : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      )}
    </ChartContainer>
  );
}
