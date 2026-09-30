import { format } from 'date-fns'
import { DAY_MS, fromKey } from '../../lib/dates'
import { curve, REVIEW_AT } from '../../lib/retention'
import type { DayKey, Topic } from '../../lib/types'

const W = 560
const H = 190
const PAD = { l: 36, r: 12, t: 14, b: 26 }

/** Saw-tooth forgetting curve for one topic: past solid, forecast dashed. */
export function RetentionCurve({ topic, examDay, now }: { topic: Topic; examDay?: DayKey; now: number }) {
  const first = topic.reviews.length ? Math.min(...topic.reviews.map((r) => Date.parse(r.at))) : now
  const from = Math.max(first - DAY_MS, now - 35 * DAY_MS)
  const examAt = examDay ? fromKey(examDay).getTime() + 9 * 3_600_000 : null
  let to = now + 21 * DAY_MS
  if (examAt && examAt > now) to = Math.min(Math.max(to, examAt + 3 * DAY_MS), now + 70 * DAY_MS)

  const x = (t: number) => PAD.l + ((t - from) / (to - from)) * (W - PAD.l - PAD.r)
  const y = (r: number) => PAD.t + (1 - r) * (H - PAD.t - PAD.b)

  const pts = curve(topic, from, to, 160)
  const past = pts.filter((p) => p.t <= now && p.r !== null)
  const future = pts.filter((p) => p.t >= now && p.r !== null)
  // Stitch the "now" point in so the two halves meet.
  const nowPt = curve(topic, now, now, 0)[0]
  if (nowPt.r !== null) {
    past.push(nowPt)
    future.unshift(nowPt)
  }

  const line = (ps: typeof pts) => ps.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.r as number).toFixed(1)}`).join(' ')
  const area = past.length
    ? `${line(past)} L${x(past[past.length - 1].t).toFixed(1)},${y(0)} L${x(past[0].t).toFixed(1)},${y(0)} Z`
    : ''

  const ticks: number[] = []
  const stepDays = (to - from) / DAY_MS > 40 ? 14 : 7
  for (let t = now; t > from; t -= stepDays * DAY_MS) ticks.unshift(t)
  for (let t = now + stepDays * DAY_MS; t < to; t += stepDays * DAY_MS) ticks.push(t)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Forgetting curve for ${topic.name}`} style={{ overflow: 'visible' }}>
      {[0, 0.5, 1].map((r) => (
        <g key={r}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(r)} y2={y(r)} stroke="var(--hair)" strokeWidth="1" />
          <text x={PAD.l - 8} y={y(r) + 4} textAnchor="end" fontSize="10" fill="var(--ink-3)" fontFamily="var(--font-mono)">
            {r * 100}%
          </text>
        </g>
      ))}
      <line
        x1={PAD.l}
        x2={W - PAD.r}
        y1={y(REVIEW_AT)}
        y2={y(REVIEW_AT)}
        stroke="var(--warn)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <text x={W - PAD.r} y={y(REVIEW_AT) - 5} textAnchor="end" fontSize="10" fill="var(--warn)" fontFamily="var(--font-mono)">
        review line
      </text>

      {ticks.map((t) => (
        <text
          key={t}
          x={x(t)}
          y={H - 6}
          textAnchor="middle"
          fontSize="10"
          fill="var(--ink-3)"
          fontFamily="var(--font-mono)"
        >
          {Math.abs(t - now) < DAY_MS / 2 ? 'now' : format(t, 'd MMM')}
        </text>
      ))}

      {area && <path d={area} fill="var(--c-soft)" />}
      {past.length > 1 && <path d={line(past)} fill="none" stroke="var(--c)" strokeWidth="2.5" strokeLinejoin="round" />}
      {future.length > 1 && (
        <path d={line(future)} fill="none" stroke="var(--c)" strokeWidth="2" strokeDasharray="5 5" opacity="0.8" />
      )}

      {topic.reviews
        .map((r) => Date.parse(r.at))
        .filter((t) => t >= from)
        .map((t) => (
          <circle key={t} cx={x(t)} cy={y(1)} r="4.5" fill="var(--card)" stroke="var(--c)" strokeWidth="2" />
        ))}

      <line x1={x(now)} x2={x(now)} y1={PAD.t - 4} y2={y(0)} stroke="var(--ink)" strokeWidth="1.5" />

      {examAt && examAt > from && examAt < to && (
        <g>
          <line x1={x(examAt)} x2={x(examAt)} y1={PAD.t - 4} y2={y(0)} stroke="var(--bad)" strokeWidth="1.5" strokeDasharray="2 3" />
          <rect x={x(examAt) - 22} y={PAD.t - 12} width="44" height="16" rx="3" fill="var(--bad)" />
          <text x={x(examAt)} y={PAD.t} textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700" fontFamily="var(--font-mono)">
            EXAM
          </text>
        </g>
      )}

      {topic.lastReviewed === null && (
        <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="13" fill="var(--ink-3)">
          No reviews yet — the curve starts the first time you study it.
        </text>
      )}
    </svg>
  )
}
