import clsx from 'clsx'
import type { AttendanceHealth } from '../../lib/attendance'
import { healthLabel } from '../../lib/attendance'

export function Stamp({ health, className }: { health: AttendanceHealth; className?: string }) {
  return (
    <span className={clsx('stamp', health !== 'none' && `stamp--${health}`, className)}>
      {healthLabel(health)}
    </span>
  )
}
