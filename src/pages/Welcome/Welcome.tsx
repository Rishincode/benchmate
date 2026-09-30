import clsx from 'clsx'
import { ArrowLeft, ArrowRight, Check, Plus, ShieldCheck } from '@phosphor-icons/react'
import { format } from 'date-fns'
import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { LogoMark } from '../../components/common/Logo'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { BRANCHES, findInCatalog, suggestSubjects, type BranchId, type CatalogSubject } from '../../lib/catalog'
import { freeColor } from '../../lib/colors'
import { addDaysKey, fromKey, todayKey, weekStartKey } from '../../lib/dates'
import { uid } from '../../lib/id'
import type { SubjectColor } from '../../lib/types'
import { demoData } from '../../store/seed'
import { useStore } from '../../store/store'
import { usePageTitle } from '../../store/title'
import styles from './Welcome.module.css'

const FEATURES = [
  {
    n: '01',
    title: 'Bunk budget',
    text: 'Knows your timetable, so it can tell you exactly how many classes you can skip and still clear 75%.',
    color: 'leaf',
  },
  {
    n: '02',
    title: 'Start-by dates',
    text: 'Due dates don’t tell you much. We work backwards from every deadline and tell you when to start.',
    color: 'tomato',
  },
  {
    n: '03',
    title: 'Fade map',
    text: 'Your syllabus, topic by topic, fading as you forget it. Review just before it slips.',
    color: 'cobalt',
  },
  {
    n: '04',
    title: 'Reality check',
    text: 'Learns that your “1 hour” lab record takes 1h 50m, and plans your week around that.',
    color: 'marigold',
  },
  {
    n: '05',
    title: 'Doubt log',
    text: 'Every “wait, what?” from class stays on a list until someone’s answered it.',
    color: 'grape',
  },
  {
    n: '06',
    title: 'Weekly receipt',
    text: 'Your week itemised, like a shop receipt. Easy to screenshot and send to the group chat.',
    color: 'teal',
  },
] as const

const STEPS = ['You', 'Subjects', 'Semester']
const STARTED = [
  { label: 'This week', weeks: 0 },
  { label: '2 weeks ago', weeks: 2 },
  { label: 'A month ago', weeks: 4 },
  { label: '2 months ago', weeks: 8 },
  { label: '3 months ago', weeks: 12 },
]
const LENGTHS = [14, 16, 18, 20]

/** "Engineering Drawing Lab" → "EDL" */
function shortCode(name: string) {
  const code = name
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-Z]/.test(w))
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 5)
  return code.length >= 2 ? code : name.slice(0, 4).toUpperCase()
}

export function Welcome() {
  usePageTitle('Welcome')
  const onboarded = useStore((s) => s.onboarded)
  const finishOnboarding = useStore((s) => s.finishOnboarding)
  const addTopics = useStore((s) => s.addTopics)
  const replaceData = useStore((s) => s.replaceData)
  // Where to go once setup is saved. Kept in state so it wins over the "already set up" redirect.
  const [next, setNext] = useState<string | null>(null)

  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [branch, setBranch] = useState<BranchId | ''>('')
  const [year, setYear] = useState(0)
  const [sem, setSem] = useState(0)

  const [picked, setPicked] = useState<string[]>([])
  const [custom, setCustom] = useState<CatalogSubject[]>([])
  const [customName, setCustomName] = useState('')
  const [withTopics, setWithTopics] = useState(true)

  const today = todayKey()
  const [startedWeeks, setStartedWeeks] = useState(0)
  const [lengthWeeks, setLengthWeeks] = useState(18)
  const [customDates, setCustomDates] = useState(false)
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(today)
  const autoStart = addDaysKey(weekStartKey(today), -startedWeeks * 7)
  const autoEnd = addDaysKey(autoStart, lengthWeeks * 7 - 3)
  const semStart = customDates ? start : autoStart
  const semEnd = customDates ? end : autoEnd
  const datesOk = !!semStart && !!semEnd && semEnd > semStart
  const [threshold, setThreshold] = useState(75)

  const options = [...(year ? suggestSubjects(branch, year) : []), ...custom]
  const chosen = options.filter((o) => picked.includes(o.name))

  const toggle = (n: string) => setPicked((xs) => (xs.includes(n) ? xs.filter((x) => x !== n) : [...xs, n]))

  const addCustom = () => {
    const n = customName.trim()
    if (!n) return
    const subject = findInCatalog(shortCode(n), n) ?? { code: shortCode(n), name: n, credits: 3, topics: [] }
    if (!options.some((o) => o.name === subject.name)) setCustom((xs) => [...xs, subject])
    setPicked((xs) => (xs.includes(subject.name) ? xs : [...xs, subject.name]))
    setCustomName('')
  }

  const finish = () => {
    if (!datesOk) return
    const colors: SubjectColor[] = []
    const subjects = chosen.map((c) => {
      const color = freeColor(colors)
      colors.push(color)
      return {
        name: c.name,
        code: c.code,
        color,
        credits: c.credits,
        baseHeld: 0,
        baseAttended: 0,
        finalMax: 60,
        assessments: [
          { id: uid(), name: 'Internal test 1', max: 15, scored: null },
          { id: uid(), name: 'Internal test 2', max: 15, scored: null },
          { id: uid(), name: 'Assignments', max: 10, scored: null },
        ],
      }
    })
    const branchLabel = BRANCHES.find((b) => b.id === branch)?.label
    finishOnboarding(
      {
        name: name.trim(),
        college: [branchLabel && `B.Tech ${branchLabel}`, sem && `Sem ${sem}`].filter(Boolean).join(' · '),
        branch,
        year,
        semesterStart: semStart,
        semesterEnd: semEnd,
        threshold,
      },
      subjects,
    )
    if (withTopics) {
      for (const s of useStore.getState().subjects) {
        const topics = chosen.find((c) => c.name === s.name)?.topics ?? []
        if (topics.length) addTopics(s.id, 'Core syllabus', topics)
      }
    }
    setNext(subjects.length ? '/timetable' : '/subjects')
  }

  const tryDemo = () => {
    replaceData(demoData(name.trim() || 'Sam'))
    setNext('/')
  }

  if (next) return <Navigate to={next} replace />
  if (onboarded) return <Navigate to="/" replace />

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.brand}>
          <LogoMark size={34} />
          <span>benchmate</span>
        </div>

        <h1 className={styles.headline}>
          The study planner that does the <span className="mark">maths</span>.
        </h1>
        <p className={styles.lede}>
          It works out how many classes you can skip, when you really need to start that assignment, and which topics
          you’re starting to forget.
        </p>
        <a href="#setup" className={clsx('btn btn--accent btn--lg', styles.jump)}>
          Get started <ArrowRight size={18} />
        </a>

        <ol className={styles.features}>
          {FEATURES.map((f, i) => (
            <li key={f.n} className={styles.feature} data-color={f.color} style={{ animationDelay: `${120 + i * 60}ms` }}>
              <span className={clsx('mono', styles.featureNum)}>{f.n}</span>
              <strong>{f.title}</strong>
              <span>{f.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="setup" className={styles.setup}>
        <div className={clsx('card card--raised', styles.card)}>
          <ol className={styles.steps} aria-label="Setup steps">
            {STEPS.map((label, i) => (
              <li key={label} className={clsx(i === step && styles.stepOn, i < step && styles.stepDone)} aria-current={i === step ? 'step' : undefined}>
                <span className={styles.stepDot}>{i < step ? <Check size={12} weight="bold" /> : i + 1}</span>
                {label}
              </li>
            ))}
          </ol>

          {step === 0 && (
            <div className={styles.pane} key="s0">
              <div className={styles.cardHead}>
                <div className="eyebrow">Two minutes, mostly tapping</div>
                <h2>Hey! Tell us about you.</h2>
              </div>
              <Field label="What should we call you?" aside="Optional">
                {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" autoComplete="given-name" />}
              </Field>
              <div className="field">
                <span className="field__label">Branch</span>
                <div className={styles.grid3}>
                  {BRANCHES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className="pick"
                      aria-pressed={branch === b.id}
                      onClick={() => {
                        setBranch(b.id)
                        setPicked([])
                      }}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field__label">Year</span>
                <div className={styles.grid4}>
                  {[1, 2, 3, 4].map((y) => (
                    <button
                      key={y}
                      type="button"
                      className="pick"
                      aria-pressed={year === y}
                      onClick={() => {
                        setYear(y)
                        setSem(y * 2 - 1)
                        setPicked([])
                      }}
                    >
                      {['1st', '2nd', '3rd', '4th'][y - 1]} year
                    </button>
                  ))}
                </div>
              </div>
              {year > 0 && (
                <div className="field">
                  <span className="field__label">Semester</span>
                  <div className={styles.grid2}>
                    {[year * 2 - 1, year * 2].map((n) => (
                      <button key={n} type="button" className="pick" aria-pressed={sem === n} onClick={() => setSem(n)}>
                        Semester {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <Button variant="accent" size="lg" block disabled={!year} onClick={() => setStep(1)}>
                {year ? 'Next: pick your subjects' : 'Pick your year to continue'} <ArrowRight size={18} />
              </Button>
              <div className={styles.or}>
                <span>or just look around</span>
              </div>
              <Button size="lg" block onClick={tryDemo}>
                Explore with a sample semester
              </Button>
            </div>
          )}

          {step === 1 && (
            <div className={styles.pane} key="s1">
              <div className={styles.cardHead}>
                <div className="eyebrow">Tap the ones you have this semester</div>
                <h2>Your subjects</h2>
              </div>
              <div className={styles.pickHead}>
                <span className="muted">{chosen.length} selected</span>
                {options.length > 0 && (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => setPicked(chosen.length === options.length ? [] : options.map((o) => o.name))}
                  >
                    {chosen.length === options.length ? 'Clear all' : 'Select all'}
                  </button>
                )}
              </div>
              <div className={styles.subjectGrid}>
                {options.map((o) => {
                  const on = picked.includes(o.name)
                  return (
                    <button key={o.name} type="button" className="pick pick--tile" aria-pressed={on} onClick={() => toggle(o.name)}>
                      <span className="mono">{o.code}</span>
                      <small>{o.name}</small>
                      {on && (
                        <span className="pick-check">
                          <Check size={11} weight="bold" />
                        </span>
                      )}
                    </button>
                  )
                })}
                {!options.length && <p className="muted">No suggestions for this branch — add yours below.</p>}
              </div>
              <form
                className={styles.customRow}
                onSubmit={(e) => {
                  e.preventDefault()
                  addCustom()
                }}
              >
                <Input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Something missing? Type it here" aria-label="Add another subject" />
                <Button type="submit" icon={<Plus size={16} />} disabled={!customName.trim()}>
                  Add
                </Button>
              </form>
              <button type="button" className={styles.toggleRow} role="switch" aria-checked={withTopics} onClick={() => setWithTopics((v) => !v)}>
                <span className={styles.switch} aria-hidden>
                  <span />
                </span>
                <span>
                  <strong>Add the standard topics to my Fade Map</strong>
                  <small>Saves typing out the syllabus. You can edit them later.</small>
                </span>
              </button>
              <div className={styles.nav}>
                <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button variant="accent" size="lg" onClick={() => setStep(2)}>
                  {chosen.length ? `Next (${chosen.length})` : 'Skip for now'} <ArrowRight size={18} />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className={styles.pane} key="s2">
              <div className={styles.cardHead}>
                <div className="eyebrow">Last bit</div>
                <h2>Your semester</h2>
              </div>
              {!customDates ? (
                <>
                  <div className="field">
                    <span className="field__label">Classes started</span>
                    <div className="picks">
                      {STARTED.map((o) => (
                        <button key={o.weeks} type="button" className="pick" aria-pressed={startedWeeks === o.weeks} onClick={() => setStartedWeeks(o.weeks)}>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field">
                    <span className="field__label">Semester length</span>
                    <div className={styles.grid4}>
                      {LENGTHS.map((w) => (
                        <button key={w} type="button" className="pick" aria-pressed={lengthWeeks === w} onClick={() => setLengthWeeks(w)}>
                          {w} weeks
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className={styles.dates}>
                    <span className="mono">{format(fromKey(semStart), 'd MMM')}</span>
                    <ArrowRight size={14} />
                    <span className="mono">{format(fromKey(semEnd), 'd MMM yyyy')}</span>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        setStart(autoStart)
                        setEnd(autoEnd)
                        setCustomDates(true)
                      }}
                    >
                      set exact dates
                    </button>
                  </p>
                </>
              ) : (
                <div className="grid-2">
                  <Field label="First day">{(id) => <Input id={id} type="date" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
                  <Field label="Last day of classes" error={datesOk ? null : 'Must be after the first day.'}>
                    {(id) => <Input id={id} type="date" value={end} onChange={(e) => setEnd(e.target.value)} />}
                  </Field>
                </div>
              )}
              <div className="field">
                <span className="field__label">Minimum attendance your college asks for</span>
                <div className={styles.grid5}>
                  {[65, 70, 75, 80, 85].map((t) => (
                    <button key={t} type="button" className="pick" aria-pressed={threshold === t} onClick={() => setThreshold(t)}>
                      {t}%
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.nav}>
                <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button variant="accent" size="lg" disabled={!datesOk} onClick={finish}>
                  Start my semester <ArrowRight size={18} />
                </Button>
              </div>
            </div>
          )}
        </div>

        <p className={styles.privacy}>
          <ShieldCheck size={16} />
          Everything stays in this browser. No account, no tracking, no ads.
        </p>
      </section>
    </div>
  )
}
