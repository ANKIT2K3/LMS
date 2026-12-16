export type TrendChartPoint = Readonly<{
  label: string
  value: number
}>

type TrendChartProps = {
  data: readonly TrendChartPoint[]
  label: string
  maxValue?: number
}

const chart = {
  left: 44,
  right: 590,
  top: 12,
  bottom: 124,
  height: 112,
}

export function TrendChart({ data, label, maxValue }: TrendChartProps) {
  const upperBound = Math.max(1, maxValue ?? 0, ...data.map(({ value }) => value))
  const points = data.map(({ label: pointLabel, value }, index) => ({
    label: pointLabel,
    value,
    x: data.length > 1 ? chart.left + (index * (chart.right - chart.left)) / (data.length - 1) : (chart.left + chart.right) / 2,
    y: chart.bottom - (Math.max(0, value) / upperBound) * chart.height,
  }))
  const line = points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ')

  return (
    <div className="ui-trend-chart" role="img" aria-label={label}>
      <svg viewBox="0 0 600 164" aria-hidden="true">
        {[0, 0.5, 1].map((fraction) => {
          const y = chart.bottom - fraction * chart.height
          return (
            <g key={fraction}>
              <line className="ui-trend-chart__grid" x1={chart.left} y1={y} x2={chart.right} y2={y} />
              <text className="ui-trend-chart__axis-label" x="30" y={y + 4} textAnchor="end">
                {Math.round(upperBound * fraction)}
              </text>
            </g>
          )
        })}
        {points.length > 1 && <path className="ui-trend-chart__line" d={line} />}
        {points.map(({ label: pointLabel, value, x, y }) => (
          <g key={pointLabel}>
            <title>{`${pointLabel}: ${value}`}</title>
            <circle className="ui-trend-chart__point" cx={x} cy={y} r="3.5" />
            <text className="ui-trend-chart__axis-label" x={x} y="151" textAnchor="middle">{pointLabel}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}
