import clsx from 'clsx'
import { CaretLeft, CaretRight, DownloadSimple, Fire, ShareNetwork, TrendDown, TrendUp } from '@phosphor-icons/react'
import { format, getISOWeek } from 'date-fns'
import { toPng } from 'html-to-image'
import { useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../components/common/PageHeader'
import { SharpestHours } from '../../components/common/SharpestHours'
import { Button } from '../../components/ui/Button'
import { addDaysKey, fmtMin, fromKey, toKey, weekStartKey } from '../../lib/dates'
import { focusStreak, weekRecap } from '../../lib/recap'
import { useNow, useSubjectMap, useToday } from '../../store/hooks'
import { useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { usePageTitle } from '../../store/title'
import styles from './Recap.module.css'

const TEETH = 28

/** Zig-zag torn edges drawn with clip-path, so no images or gradients are needed. */
function receiptClip(): string {
  const top: string[] = []
  const bottom: string[] = []
  for (let i = 0; i <= TEETH * 2; i++) {
    const x = (i / (TEETH * 2)) * 100
    top.push(`${x}% ${i % 2 ? 0 : 7}px`)
    bottom.push(`${100 - x}% calc(100% - ${i % 2 ? 0 : 7}px)`)
  }
  return `polygon(${[...top, ...bottom].join(', ')})`
}
const CLIP = receiptClip()

/** Deterministic fake barcode from a string, so each week's receipt looks different. */
function Barcode({ seed }: { seed: string }) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const bars: number[] = []
  for (let i = 0; i < 46; i++) {
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    bars.push(((h >>> 0) % 3) + 1)
  }
  let x = 0
  return (
    <svg viewBox="0 0 200 44" className={styles.barcode} aria-hidden preserveAspectRatio="none">
      {bars.map((w, i) => {
        const rect = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w * 1.4} height={44} fill="currentColor" /> : null
        x += w * 1.4 + 0.6
        return rect
      })}
    </svg>
  )
}

/** Focus minutes for each day of the week, stacked by subject. */
function DayByDay({ start, today }: { start: string; today: string }) {
  const sessions = useStore((s) => s.sessions)
  const subjects = useSubjectMap()
  const days = Array.from({ length: 7 }, (_, i) => addDaysKey(start, i))
  const perDay = days.map((d) => {
    const mine = sessions.filter((s) => toKey(new Date(s.startedAt)) === d)
    const bySubject = new Map<string, number>()
    for (const s of mine) bySubject.set(s.subjectId ?? '', (bySubject.get(s.subjectId ?? '') ?? 0) + s.minutes)
    return { d, total: mine.reduce((n, s) => n + s.minutes, 0), parts: [...bySubject.entries()] }
  })
  const max = Math.max(60, ...perDay.map((p) => p.total))

  return (
    <section className="card">
      <div className="card__head">
        <h2 className="card__title">Day by day</h2>
        <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
          focus time, by subject
        </span>
      </div>
      <div className="card__body">
        <div className={styles.days}>
          {perDay.map(({ d, total, parts }) => (
            <div key={d} className={clsx(styles.day, d === today && styles.dayToday, d > today && styles.dayFuture)}>
              <span className={clsx('mono', styles.dayVal)}>{total ? fmtMin(total) : ''}</span>
              <span className={styles.dayStack}>
                {parts.map(([sid, min]) => (
                  <span key={sid} data-color={subjects.get(sid)?.color ?? 'none'} style={{ height: `${(min / max) * 100}%` }} />
                ))}
              </span>
              <span className={styles.dayName}>{format(fromKey(d), 'EEE')}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const Line = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className={clsx(styles.line, strong && styles.lineStrong)}>
    <span>{label}</span>
    <span className={styles.dots} />
    <span>{value}</span>
  </div>
)

export function Recap() {
  usePageTitle('Weekly receipt')
  const today = useToday()
  const data = useStore()
  const subjects = useSubjectMap()
  const [start, setStart] = useState(weekStartKey(today))
  const receipt = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)

  const recap = useMemo(() => weekRecap(data, start), [data, start])
  const prev = useMemo(() => weekRecap(data, addDaysKey(start, -7)), [data, start])
  const streak = focusStreak(data.sessions, today)
  const isCurrent = start === weekStartKey(today)
  const printedAt = useNow(60_000)

  const daysSoFar = isCurrent ? Math.min(7, Math.floor((fromKey(today).getTime() - fromKey(start).getTime()) / 86_400_000) + 1) : 7
  const stars = Math.round((recap.activeDays / daysSoFar) * 5)
  const delta = recap.focusMin - prev.focusMin
  const weekNo = getISOWeek(fromKey(start))
  const code = `BM-${format(fromKey(start), 'yyyy')}-W${String(weekNo).padStart(2, '0')}-${(data.settings.name || 'YOU').toUpperCase().slice(0, 6)}`

  const toImage = async () => {
    if (!receipt.current) return null
    setSaving(true)
    try {
      return await toPng(receipt.current, { pixelRatio: 3, cacheBust: true })
    } catch {
      toast('Couldn’t make the image. Try a screenshot instead.', { tone: 'bad' })
      return null
    } finally {
      setSaving(false)
    }
  }

  const download = async () => {
    const url = await toImage()
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `benchmate-receipt-week-${weekNo}.png`
    a.click()
    toast('Receipt saved', { tone: 'good' })
  }

  const share = async () => {
    const url = await toImage()
    if (!url) return
    try {
      const blob = await (await fetch(url)).blob()
      const file = new File([blob], `benchmate-week-${weekNo}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My study week' })
      } else {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        toast('Copied to clipboard — paste it anywhere', { tone: 'good' })
      }
    } catch {
      // User cancelled the share sheet; nothing to do.
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Weekly receipt"
        title={
          <>
            Your week, <span className="mark">itemised</span>.
          </>
        }
        lede="Everything you put into this week, printed like a shop receipt. Save it, share it with your study group, or just look at it on Sunday night."
      />

      <div className={styles.layout}>
        <div className={styles.receiptCol}>
          <div className={styles.weekNav}>
            <Button iconOnly size="sm" aria-label="Previous week" onClick={() => setStart(addDaysKey(start, -7))}>
              <CaretLeft size={16} />
            </Button>
            <span className="mono">
              {format(fromKey(start), 'd MMM')} – {format(fromKey(addDaysKey(start, 6)), 'd MMM')}
            </span>
            <Button iconOnly size="sm" aria-label="Next week" disabled={isCurrent} onClick={() => setStart(addDaysKey(start, 7))}>
              <CaretRight size={16} />
            </Button>
          </div>

          <div className={styles.receiptWrap}>
            <div ref={receipt} className={styles.receipt} style={{ clipPath: CLIP }}>
              <div className={styles.center}>
                <div className={styles.brand}>** BENCHMATE **</div>
                <div>WEEKLY STUDY RECEIPT</div>
                <div className={styles.small}>
                  {[data.settings.name, data.settings.college].filter(Boolean).join(' · ') || 'A very busy student'}
                </div>
              </div>
              <div className={styles.rule} />
              <Line label="WEEK" value={`${format(fromKey(start), 'd MMM')} – ${format(fromKey(recap.end), 'd MMM yyyy')}`.toUpperCase()} />
              <Line label="PRINTED" value={format(printedAt, 'EEE d MMM, HH:mm').toUpperCase()} />
              <div className={styles.rule} />

              <div className={styles.section}>FOCUS TIME</div>
              {recap.bySubject.length ? (
                recap.bySubject.map((r) => (
                  <Line key={r.subjectId ?? 'none'} label={`  ${r.subjectId ? (subjects.get(r.subjectId)?.code ?? 'OTHER') : 'GENERAL'}`} value={fmtMin(r.min)} />
                ))
              ) : (
                <div className={styles.small}>  nothing logged. yet.</div>
              )}
              <div className={styles.rule} />
              <Line label="SUBTOTAL" value={fmtMin(recap.focusMin)} strong />
              <Line label="SESSIONS" value={String(recap.sessions)} />
              {recap.bestDay && <Line label="BEST DAY" value={`${format(fromKey(recap.bestDay.day), 'EEE').toUpperCase()}  ${fmtMin(recap.bestDay.min)}`} />}
              <div className={styles.rule} />
              <Line label="TASKS DONE" value={String(recap.tasksDone)} />
              <Line label="CLASSES ATTENDED" value={`${recap.classesAttended}/${recap.classesAttended + recap.classesMissed}`} />
              <Line label="BUNKS USED" value={String(recap.classesMissed)} />
              <Line label="TOPICS REVISED" value={String(recap.reviews)} />
              <Line label="DOUBTS LOGGED" value={String(recap.doubtsLogged)} />
              <Line label="DOUBTS CLEARED" value={String(recap.doubtsCleared)} />
              <div className={styles.ruleDouble} />
              <Line label="EFFORT" value={'★'.repeat(stars) + '☆'.repeat(5 - stars)} strong />
              <div className={clsx(styles.center, styles.small)}>
                ({recap.activeDays} of {daysSoFar} days showed up)
              </div>
              <div className={styles.rule} />
              <Barcode seed={code + recap.focusMin} />
              <div className={clsx(styles.center, styles.small)}>{code}</div>
              <div className={clsx(styles.center, styles.thanks)}>
                <div>THANK YOU FOR STUDYING</div>
                <div className={styles.small}>no refunds on time wasted</div>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <Button variant="primary" icon={<DownloadSimple size={17} />} onClick={download} disabled={saving}>
              {saving ? 'Printing…' : 'Save as image'}
            </Button>
            <Button icon={<ShareNetwork size={17} />} onClick={share} disabled={saving}>
              Share
            </Button>
          </div>
        </div>

        <aside className={styles.aside}>
          <div className={styles.kpis}>
            <div className="card">
              <div className="card__body">
                <span className="eyebrow">Focus this week</span>
                <div className={clsx('mono', styles.kpi)}>{fmtMin(recap.focusMin)}</div>
                {prev.focusMin > 0 || recap.focusMin > 0 ? (
                  <span className={clsx(styles.delta, delta >= 0 ? styles.up : styles.down)}>
                    {delta >= 0 ? <TrendUp size={14} /> : <TrendDown size={14} />}
                    {fmtMin(Math.abs(delta))} {delta >= 0 ? 'more' : 'less'} than last week
                  </span>
                ) : (
                  <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
                    Start a focus session to fill this in.
                  </span>
                )}
              </div>
            </div>
            <div className="card">
              <div className="card__body">
                <span className="eyebrow">Streak</span>
                <div className={clsx('mono', styles.kpi)}>
                  {streak}
                  <span className={styles.kpiUnit}>{streak === 1 ? 'day' : 'days'}</span>
                </div>
                <span className={clsx(styles.delta, streak >= 3 && styles.up)}>
                  <Fire size={14} weight={streak ? 'fill' : 'bold'} />
                  {streak ? 'with at least one session' : 'one session starts it'}
                </span>
              </div>
            </div>
          </div>
          <DayByDay start={start} today={today} />
          <SharpestHours />
        </aside>
      </div>
    </div>
  )
}
