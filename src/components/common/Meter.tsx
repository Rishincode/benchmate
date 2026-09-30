import type { CSSProperties } from 'react'

export function Meter({
  value,
  max = 100,
  tick,
  color,
  label,
}: {
  value: number
  max?: number
  /** Position (same unit as value) to draw a threshold tick at. */
  tick?: number
  color?: string
  label: string
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      className="meter"
      role="meter"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      style={color ? ({ '--c': color } as CSSProperties) : undefined}
    >
      <div className="meter__fill" style={{ width: `${pct}%` }} />
      {tick !== undefined && <div className="meter__tick" style={{ left: `calc(${(tick / max) * 100}% - 1px)` }} />}
    </div>
  )
}
