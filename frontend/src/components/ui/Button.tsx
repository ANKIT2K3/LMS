import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'

type ButtonAppearance = {
  variant?: 'primary' | 'ghost' | 'lite'
  size?: 'default' | 'small' | 'icon'
}

function buttonClass({ variant = 'primary', size = 'default' }: ButtonAppearance, className = '') {
  return `ui-button ui-button--${variant} ui-button--${size} ${className}`.trim()
}

export function Button({
  type = 'button', variant, size, className, ...props
}: ComponentProps<'button'> & ButtonAppearance) {
  return <button type={type} className={buttonClass({ variant, size }, className)} {...props} />
}

export function ButtonLink({
  variant, size, className, ...props
}: ComponentProps<typeof Link> & ButtonAppearance) {
  return <Link className={buttonClass({ variant, size }, className)} {...props} />
}
