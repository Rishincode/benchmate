import clsx from 'clsx'
import type { ReactNode } from 'react'

interface Option<T extends string> {
  value: T
  label: ReactNode
  count?: number
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  block,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: Option<T>[]
  block?: boolean
  label: string
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={clsx('seg', block && 'seg--block', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="seg__opt"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span className="count">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
