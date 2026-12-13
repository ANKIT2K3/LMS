type SpinnerProps = {
  label?: string
  inline?: boolean
}

export function Spinner({ label = 'Loading', inline = false }: SpinnerProps) {
  return (
    <span className={`ui-spinner-status${inline ? ' ui-spinner-status--inline' : ' ui-spinner-status--block'}`} role="status" aria-live="polite">
      <span className="ui-spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
