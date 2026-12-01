import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'

type InputProps = ComponentProps<'input'> & {
  label: string
  hint?: string
  error?: string
  leading?: ReactNode
}

export function Input({
  id, label, hint, error, leading, className = '', 'aria-describedby': description,
  'aria-invalid': invalid, ...props
}: InputProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const hintId = hint ? `${fieldId}-hint` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [description, hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`ui-field ${className}`.trim()}>
      <label htmlFor={fieldId}>{label}</label>
      <div className="ui-field__control">
        {leading && <span className="ui-field__icon" aria-hidden="true">{leading}</span>}
        <input id={fieldId} aria-describedby={describedBy} aria-invalid={error ? true : invalid} {...props} />
      </div>
      {hint && <p id={hintId} className="ui-field__hint">{hint}</p>}
      {error && <p id={errorId} className="ui-field__error">{error}</p>}
    </div>
  )
}
