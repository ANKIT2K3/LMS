import type { ComponentProps, ReactNode } from 'react'

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`ui-card ${className}`.trim()} {...props} />
}

type CardHeaderProps = {
  title: string
  as?: 'h2' | 'h3' | 'h4'
  description?: string
  action?: ReactNode
}

export function CardHeader({ title, as: Heading = 'h2', description, action }: CardHeaderProps) {
  return (
    <header className="ui-card__header">
      <div>
        <Heading>{title}</Heading>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="ui-card__action">{action}</div>}
    </header>
  )
}

export function CardBody({ className = '', ...props }: ComponentProps<'div'>) {
  return <div className={`ui-card__body ${className}`.trim()} {...props} />
}
