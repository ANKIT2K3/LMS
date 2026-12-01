import type { ComponentProps } from 'react'

type TableProps = Omit<ComponentProps<'table'>, 'className'> & {
  caption: string
  showCaption?: boolean
}

export function Table({ caption, showCaption = false, children, ...props }: TableProps) {
  return (
    <div className="ui-table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="ui-table" {...props}>
        <caption className={showCaption ? undefined : 'sr-only'}>{caption}</caption>
        {children}
      </table>
    </div>
  )
}
