import clsx from 'clsx'
import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

interface FieldProps {
  label: ReactNode
  aside?: ReactNode
  hint?: ReactNode
  error?: string | null
  children: (id: string) => ReactNode
  className?: string
}

/** Label + control + hint. Children receive the generated id for `htmlFor`. */
export function Field({ label, aside, hint, error, children, className }: FieldProps) {
  const id = useId()
  return (
    <div className={clsx('field', className)}>
      <label htmlFor={id} className="field__label">
        <span>{label}</span>
        {aside && <small>{aside}</small>}
      </label>
      {children(id)}
      {error ? <span className="field__error">{error}</span> : hint ? <span className="field__hint">{hint}</span> : null}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }>(
  function Input({ className, mono, ...rest }, ref) {
    return <input ref={ref} className={clsx('input', mono && 'input--mono', className)} {...rest} />
  },
)

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, ...rest },
  ref,
) {
  return <select ref={ref} className={clsx('select', className)} {...rest} />
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...rest }, ref) {
    return <textarea ref={ref} className={clsx('textarea', className)} {...rest} />
  },
)

/**
 * Number field that lets you type freely and only clamps when you leave the
 * field (or press Enter) — so typing "30" doesn't get clamped to 5 at the "3".
 */
export function NumberInput({
  value,
  onCommit,
  min,
  max,
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'min' | 'max'> & {
  value: number
  onCommit: (n: number) => void
  min: number
  max: number
}) {
  const [text, setText] = useState(String(value))
  const [synced, setSynced] = useState(value)
  if (synced !== value) {
    setSynced(value)
    setText(String(value))
  }
  const commit = () => {
    const n = Number(text)
    const next = text.trim() === '' || !Number.isFinite(n) ? value : Math.min(max, Math.max(min, n))
    setText(String(next))
    if (next !== value) onCommit(next)
  }
  return (
    <input
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      className={clsx('input input--mono', className)}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit()
      }}
      {...rest}
    />
  )
}
