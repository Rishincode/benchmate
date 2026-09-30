import clsx from 'clsx'
import { Check } from '@phosphor-icons/react'
import { SUBJECT_COLORS, type SubjectColor } from '../../lib/types'
import styles from './ColorPicker.module.css'

export function ColorPicker({
  value,
  onChange,
  taken = [],
}: {
  value: SubjectColor
  onChange: (c: SubjectColor) => void
  /** Colours already used by other subjects — shown dimmed, still selectable. */
  taken?: SubjectColor[]
}) {
  return (
    <div className={styles.row} role="radiogroup" aria-label="Colour">
      {SUBJECT_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          title={c}
          data-color={c}
          className={clsx(styles.swatch, taken.includes(c) && value !== c && styles.taken)}
          onClick={() => onChange(c)}
        >
          {value === c && <Check size={14} weight="bold" />}
        </button>
      ))}
    </div>
  )
}
