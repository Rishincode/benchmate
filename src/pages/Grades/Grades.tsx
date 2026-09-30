import clsx from 'clsx'
import { Books, Info, Plus, Target, X } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { Empty } from '../../components/ui/Empty'
import { Select } from '../../components/ui/Field'
import { gradeOutlook, sgpa, type GradeOutlook } from '../../lib/grades'
import { uid } from '../../lib/id'
import type { Assessment, GradeBand, Subject } from '../../lib/types'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import styles from './Grades.module.css'

const num = (v: string): number | null => (v.trim() === '' ? null : Math.max(0, Number(v)))

/** Number input that lets you type "12." on the way to "12.5" (half marks are common). */
function NumCell({
  value,
  onChange,
  className,
  label,
  placeholder,
  allowEmpty,
}: {
  value: number | null
  onChange: (v: number | null) => void
  className?: string
  label: string
  placeholder?: string
  allowEmpty?: boolean
}) {
  const [text, setText] = useState(value === null ? '' : String(value))
  const [synced, setSynced] = useState(value)
  if (synced !== value) {
    // Value changed from outside (e.g. undo) — adopt it.
    setSynced(value)
    setText(value === null ? '' : String(value))
  }
  return (
    <input
      className={className}
      inputMode="decimal"
      placeholder={placeholder}
      aria-label={label}
      value={text}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1')
        setText(t)
        if (t === '' && allowEmpty) {
          setSynced(null)
          onChange(null)
        } else if (t !== '' && !t.endsWith('.')) {
          const n = num(t) ?? 0
          setSynced(n)
          onChange(n)
        }
      }}
      onBlur={() => setText(value === null ? '' : String(value))}
    />
  )
}

function AssessmentTable({ subject }: { subject: Subject }) {
  const updateSubject = useStore((s) => s.updateSubject)
  const setAssessments = (assessments: Assessment[]) => updateSubject(subject.id, { assessments })
  const patch = (id: string, p: Partial<Assessment>) =>
    setAssessments(subject.assessments.map((a) => (a.id === id ? { ...a, ...p } : a)))

  return (
    <div className={styles.table}>
      <div className={clsx(styles.tr, styles.th)}>
        <span>Assessment</span>
        <span>Scored</span>
        <span>Out of</span>
        <span />
      </div>
      {subject.assessments.map((a) => {
        const over = a.scored !== null && a.scored > a.max
        return (
          <div key={a.id} className={styles.tr}>
            <input className={styles.cellName} value={a.name} onChange={(e) => patch(a.id, { name: e.target.value })} aria-label="Assessment name" />
            <NumCell
              className={clsx('mono', styles.cellNum, a.scored === null && styles.pending, over && styles.invalid)}
              placeholder="—"
              allowEmpty
              value={a.scored}
              onChange={(v) => patch(a.id, { scored: v })}
              label={`${a.name} score`}
            />
            <NumCell
              className={clsx('mono', styles.cellNum)}
              value={a.max}
              onChange={(v) => patch(a.id, { max: v ?? 0 })}
              label={`${a.name} maximum`}
            />
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label={`Remove ${a.name}`}
              onClick={() => setAssessments(subject.assessments.filter((x) => x.id !== a.id))}
            >
              <X size={13} />
            </button>
          </div>
        )
      })}
      <div className={clsx(styles.tr, styles.finalRow)}>
        <span className={styles.cellName}>
          <strong>End-sem exam</strong>
        </span>
        <span className="muted mono">?</span>
        <NumCell
          className={clsx('mono', styles.cellNum)}
          value={subject.finalMax}
          onChange={(v) => updateSubject(subject.id, { finalMax: v ?? 0 })}
          label="End-sem maximum"
        />
        <span />
      </div>
      <button
        type="button"
        className={styles.addRow}
        onClick={() => setAssessments([...subject.assessments, { id: uid(), name: `Assessment ${subject.assessments.length + 1}`, max: 10, scored: null }])}
      >
        <Plus size={14} /> Add an assessment
      </button>
    </div>
  )
}

function Outlook({ subject, outlook }: { subject: Subject; outlook: GradeOutlook }) {
  return (
    <ul className={styles.outlook}>
      {outlook.rows.map((r) => {
        const pos = subject.finalMax ? Math.min(100, (r.need / subject.finalMax) * 100) : 0
        return (
          <li key={r.band.label} className={clsx(styles.band, styles[`band_${r.state}`])}>
            <span className={styles.grade}>{r.band.label}</span>
            <span className={styles.bandMin}>
              {r.band.min}%<span className="muted"> +</span>
            </span>
            <span className={styles.track}>
              {r.state !== 'out' && <span className={styles.trackFill} style={{ width: `${pos}%` }} />}
              {r.state === 'possible' && <span className={styles.trackMark} style={{ left: `${pos}%` }} />}
            </span>
            <span className={styles.need}>
              {r.state === 'secured' ? (
                <span title={outlook.finalFloor > 0 ? `Just clear the ${outlook.finalFloor}/${subject.finalMax} pass mark` : undefined}>Secured</span>
              ) : r.state === 'out' ? (
                <span className="muted">Out of reach</span>
              ) : (
                <>
                  Need <strong className="mono">{r.need}</strong>
                  <span className="muted mono">/{subject.finalMax}</span>
                </>
              )}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** The grade you'd get if you scored in the final at your current internal hit-rate. */
function likelyGrade(o: GradeOutlook, finalMax: number): GradeBand | null {
  const expected = o.rate * finalMax
  return o.rows.find((r) => r.state === 'secured' || (r.state === 'possible' && r.need <= expected))?.band ?? null
}

export function Grades() {
  usePageTitle('Marks needed')
  const subjects = useStore((s) => s.subjects)
  const scale = useStore((s) => s.settings.gradeScale)
  const minFinalPct = useStore((s) => s.settings.minFinalPct)
  const [selected, setSelected] = useState<string | null>(subjects[0]?.id ?? null)
  const [targets, setTargets] = useState<Record<string, string>>({})

  const outlooks = useMemo(
    () => new Map(subjects.map((s) => [s.id, gradeOutlook(s, scale, minFinalPct)])),
    [subjects, scale, minFinalPct],
  )
  const subject = subjects.find((s) => s.id === selected) ?? subjects[0]
  const outlook = subject ? outlooks.get(subject.id) : undefined

  const plan = subjects.map((s) => {
    const o = outlooks.get(s.id)!
    const likely = likelyGrade(o, s.finalMax)
    const label = targets[s.id] ?? likely?.label ?? scale[scale.length - 1]?.label
    const band = scale.find((b) => b.label === label)
    const row = o.rows.find((r) => r.band.label === label)
    return { s, o, likely, band, row }
  })
  const projected = sgpa(plan.filter((p) => p.band).map((p) => ({ credits: p.s.credits, points: p.band!.points })))

  if (!subjects.length)
    return (
      <div>
        <PageHeader eyebrow="Marks needed" title="What do you need in the final?" />
        <Empty
          icon={<Books size={22} />}
          title="No subjects yet"
          action={
            <Link to="/subjects" className="btn btn--primary btn--sm">
              Add subjects
            </Link>
          }
        />
      </div>
    )

  return (
    <div>
      <PageHeader
        eyebrow="Marks needed"
        title={
          <>
            What do you need <span className="mark">in the final?</span>
          </>
        }
        lede="Add your internal marks as they come out. For every grade we work out the end-sem score it needs, and tell you which grades are already out of reach."
      />

      <div className={styles.picker}>
        <Select value={subject?.id} onChange={(e) => setSelected(e.target.value)} aria-label="Subject">
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </Select>
      </div>

      <div className={styles.layout}>
        <nav className={styles.subjects} aria-label="Subjects">
          {subjects.map((s) => {
            const o = outlooks.get(s.id)!
            return (
              <button
                key={s.id}
                type="button"
                data-color={s.color}
                className={clsx(styles.subjectBtn, s.id === subject?.id && styles.subjectActive)}
                onClick={() => setSelected(s.id)}
              >
                <span className="swatch" />
                <span className={styles.subjectCode}>{s.code}</span>
                <span className={styles.subjectCeil} title="Best grade still possible">
                  {o.ceiling?.label ?? '—'}
                </span>
              </button>
            )
          })}
        </nav>

        {subject && outlook && (
          <div className={styles.detail} data-color={subject.color}>
            <section className="card">
              <div className="card__head">
                <h2 className="card__title">{subject.name}</h2>
                <span className="mono muted" style={{ fontSize: 'var(--fs-xs)' }}>
                  {subject.credits} credits
                </span>
              </div>
              <div className="card__body">
                <AssessmentTable subject={subject} />
                <div className={styles.summary}>
                  <div>
                    <span className="eyebrow">In the bag</span>
                    <strong className="mono">
                      {outlook.secured}
                      <span className="muted">/{outlook.gradedMax}</span>
                    </strong>
                  </div>
                  <div>
                    <span className="eyebrow">Hit rate</span>
                    <strong className="mono">{outlook.gradedMax ? `${Math.round(outlook.rate * 100)}%` : '—'}</strong>
                  </div>
                  <div>
                    <span className="eyebrow">Best possible</span>
                    <strong className={styles.gradeLetter}>{outlook.ceiling?.label ?? '—'}</strong>
                  </div>
                </div>
              </div>
            </section>

            <section className="card card--raised">
              <div className="card__head">
                <h2 className="card__title">
                  <Target size={18} /> Grade outlook
                </h2>
                <span className="mono muted" style={{ fontSize: 'var(--fs-xs)' }}>
                  out of {outlook.totalMax}
                </span>
              </div>
              <div className="card__body stack" style={{ gap: 14 }}>
                <Outlook subject={subject} outlook={outlook} />
                <p className={styles.assume}>
                  <Info size={14} />
                  <span>
                    {outlook.pendingMax > 0 && (
                      <>
                        Assumes you score {Math.round(outlook.rate * 100)}% on the {outlook.pendingMax} marks not graded yet.{' '}
                      </>
                    )}
                    You also need {outlook.finalFloor}/{subject.finalMax} in the final itself to pass ({minFinalPct}% rule, change in
                    settings).
                  </span>
                </p>
              </div>
            </section>
          </div>
        )}
      </div>

      <section className={clsx('card', styles.sgpaCard)}>
        <div className="card__head">
          <h2 className="card__title">SGPA planner</h2>
        </div>
        <div className={styles.sgpaBody}>
          <div className={styles.sgpaTable}>
            {plan.map(({ s, band, row, likely }) => (
              <div key={s.id} className={styles.sgpaRow} data-color={s.color}>
                <span className="tag" data-color={s.color}>
                  {s.code}
                </span>
                <span className="mono muted">{s.credits} cr</span>
                <Select
                  value={band?.label ?? ''}
                  onChange={(e) => setTargets((t) => ({ ...t, [s.id]: e.target.value }))}
                  aria-label={`Target grade for ${s.code}`}
                  className={styles.sgpaSelect}
                >
                  {scale.map((b) => (
                    <option key={b.label} value={b.label}>
                      {b.label} ({b.points})
                    </option>
                  ))}
                </Select>
                <span className={clsx(styles.sgpaNeed, row?.state === 'out' && styles.bad)}>
                  {row?.state === 'out'
                    ? 'not possible'
                    : row?.state === 'secured'
                      ? 'secured'
                      : row
                        ? `need ${row.need}/${s.finalMax}`
                        : ''}
                  {likely && band?.label === likely.label && !targets[s.id] && <span className="muted"> · likely</span>}
                </span>
              </div>
            ))}
          </div>
          <div className={styles.sgpaResult}>
            <span className="eyebrow">Projected SGPA</span>
            <span className={clsx('mono', styles.sgpaBig)}>{projected === null ? '—' : projected.toFixed(2)}</span>
            <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>
              Starts from the grade you’d get scoring at your current rate. Change the targets to see what it takes.
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
