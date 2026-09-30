import { Check as CheckIcon } from '@phosphor-icons/react'

export function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className="check"
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
    >
      <CheckIcon size={14} weight="bold" />
    </button>
  )
}
