type ProgressRingProps = {
  value: number
  max: number
  label: string
  size?: number
}

export function ProgressRing({ value, max, label, size = 96 }: ProgressRingProps) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0
  const percentage = Math.round(ratio * 100)
  const circumference = 2 * Math.PI * 42

  return (
    <figure className="ui-ring" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${percentage}%`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="ui-ring__track" cx="50" cy="50" r="42" />
        <circle
          className="ui-ring__value"
          cx="50"
          cy="50"
          r="42"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
        />
      </svg>
      <span className="ui-ring__label" aria-hidden="true">{percentage}%</span>
    </figure>
  )
}
