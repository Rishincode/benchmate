import type { Subject } from '../../lib/types'

export function SubjectTag({ subject, full }: { subject?: Subject; full?: boolean }) {
  if (!subject)
    return (
      <span className="tag" data-color="none">
        General
      </span>
    )
  return (
    <span className="tag" data-color={subject.color} title={subject.name}>
      {full ? subject.name : subject.code}
    </span>
  )
}
