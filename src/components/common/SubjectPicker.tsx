import type { Subject } from '../../lib/types'

/** Tap-to-pick subject chips, in each subject's own colour. */
export function SubjectPicker({
  subjects,
  value,
  onChange,
  noneLabel,
  label = 'Subject',
}: {
  subjects: Subject[]
  value: string
  onChange: (id: string) => void
  /** When set, shows an extra chip for "no subject". */
  noneLabel?: string
  label?: string
}) {
  return (
    <div className="picks" role="radiogroup" aria-label={label}>
      {subjects.map((s) => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={value === s.id}
          data-color={s.color}
          className="pick"
          title={s.name}
          onClick={() => onChange(s.id)}
        >
          {s.code}
        </button>
      ))}
      {noneLabel && (
        <button type="button" role="radio" aria-checked={value === ''} className="pick" onClick={() => onChange('')}>
          {noneLabel}
        </button>
      )}
    </div>
  )
}
