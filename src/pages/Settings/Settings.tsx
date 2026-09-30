import { ArrowCounterClockwise, DownloadSimple, Plus, SpeakerHigh, UploadSimple, X } from '@phosphor-icons/react'
import { useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { DurationPicker } from '../../components/forms/TaskEditor'
import { Button } from '../../components/ui/Button'
import { Field, Input, NumberInput } from '../../components/ui/Field'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Segmented } from '../../components/ui/Segmented'
import { longDate, todayKey } from '../../lib/dates'
import { DEFAULT_SCALE } from '../../lib/grades'
import { chime } from '../../lib/sound'
import type { AppData, GradeBand, ThemePref } from '../../lib/types'
import { demoData } from '../../store/seed'
import { exportPayload, parseBackup, useStore } from '../../store/store'
import { toast } from '../../store/toast'
import { usePageTitle } from '../../store/title'
import styles from './Settings.module.css'

function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section id={id} className={styles.section}>
      <div className={styles.sectionHead}>
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </div>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  )
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={styles.switch} onClick={() => onChange(!checked)}>
      <span />
    </button>
  )
}

function ScaleEditor() {
  const scale = useStore((s) => s.settings.gradeScale)
  const update = useStore((s) => s.updateSettings)
  const set = (next: GradeBand[]) => update({ gradeScale: next })

  return (
    <div className={styles.scale}>
      <div className={styles.scaleHead}>
        <span>Grade</span>
        <span>Min %</span>
        <span>Points</span>
        <span />
      </div>
      {scale.map((b, i) => (
        <div key={i} className={styles.scaleRow}>
          <input className="input" value={b.label} aria-label="Grade label" onChange={(e) => set(scale.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
          <input
            className="input input--mono"
            type="number"
            min={0}
            max={100}
            value={b.min}
            aria-label={`${b.label} minimum percent`}
            onChange={(e) => set(scale.map((x, j) => (j === i ? { ...x, min: Number(e.target.value) } : x)))}
          />
          <input
            className="input input--mono"
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={b.points}
            aria-label={`${b.label} grade points`}
            onChange={(e) => set(scale.map((x, j) => (j === i ? { ...x, points: Number(e.target.value) } : x)))}
          />
          <button type="button" className="icon-btn" aria-label={`Remove ${b.label}`} onClick={() => set(scale.filter((_, j) => j !== i))} disabled={scale.length <= 1}>
            <X size={14} />
          </button>
        </div>
      ))}
      <div className="row" style={{ gap: 8, marginTop: 6 }}>
        <Button size="sm" icon={<Plus size={14} />} onClick={() => set([...scale, { label: 'F', min: 0, points: 0 }])}>
          Add grade
        </Button>
        <Button size="sm" variant="ghost" icon={<ArrowCounterClockwise size={14} />} onClick={() => set(DEFAULT_SCALE)}>
          Reset to 10-point scale
        </Button>
      </div>
    </div>
  )
}

export function Settings() {
  usePageTitle('Settings')
  const settings = useStore((s) => s.settings)
  const update = useStore((s) => s.updateSettings)
  const replaceData = useStore((s) => s.replaceData)
  const resetAll = useStore((s) => s.resetAll)
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const [holiday, setHoliday] = useState(todayKey())
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [confirm, setConfirm] = useState<'demo' | 'reset' | null>(null)

  const exportData = () => {
    const payload = exportPayload(useStore.getState())
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `benchmate-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('Backup downloaded', { tone: 'good' })
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const data = parseBackup(JSON.parse(await file.text()))
      if (!data) throw new Error('bad file')
      setPendingImport(data)
    } catch {
      toast('That doesn’t look like a Benchmate backup.', { tone: 'bad' })
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const holidays = [...settings.holidays].sort()

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Make it yours." lede="Everything here is saved on this device only. Back it up now and then." />

      <div className={styles.layout}>
        <nav className={styles.toc} aria-label="Settings sections">
          {[
            ['profile', 'Profile'],
            ['semester', 'Semester'],
            ['rules', 'College rules'],
            ['focus', 'Focus & planning'],
            ['appearance', 'Appearance'],
            ['data', 'Your data'],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>

        <div className={styles.sections}>
          <Section id="profile" title="Profile">
            <div className="grid-2">
              <Field label="Name">{(id) => <Input id={id} value={settings.name} onChange={(e) => update({ name: e.target.value })} />}</Field>
              <Field label="Course" aside="Shows on your receipt">
                {(id) => <Input id={id} value={settings.college} onChange={(e) => update({ college: e.target.value })} placeholder="B.Tech CSE · Sem 5" />}
              </Field>
            </div>
          </Section>

          <Section id="semester" title="Semester" hint="Used for week numbers, attendance projections and the semester bar.">
            <div className="grid-2">
              <Field label="Starts">
                {(id) => <Input id={id} type="date" value={settings.semesterStart} onChange={(e) => e.target.value && update({ semesterStart: e.target.value })} />}
              </Field>
              <Field label="Last day of classes" error={settings.semesterEnd <= settings.semesterStart ? 'Should be after the start.' : null}>
                {(id) => <Input id={id} type="date" value={settings.semesterEnd} onChange={(e) => e.target.value && update({ semesterEnd: e.target.value })} />}
              </Field>
            </div>
            <Field label="Holidays" hint="No classes on these days, so they’re left out of your bunk budget.">
              {(id) => (
                <div className="stack" style={{ gap: 10 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <Input id={id} type="date" value={holiday} onChange={(e) => setHoliday(e.target.value)} style={{ maxWidth: 200 }} />
                    <Button
                      onClick={() => {
                        if (holiday && !settings.holidays.includes(holiday)) update({ holidays: [...settings.holidays, holiday] })
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  {holidays.length > 0 && (
                    <div className="qchips">
                      {holidays.map((h) => (
                        <span key={h} className={styles.holiday}>
                          {longDate(h)}
                          <button type="button" aria-label={`Remove ${h}`} onClick={() => update({ holidays: settings.holidays.filter((x) => x !== h) })}>
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Field>
          </Section>

          <Section id="rules" title="College rules" hint="Every college is a little different. Match these to yours.">
            <div className="stack">
              <Field label="Minimum attendance" aside="%">
                {(id) => (
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <div className="picks">
                      {[65, 70, 75, 80, 85].map((v) => (
                        <button key={v} type="button" className="pick" aria-pressed={settings.threshold === v} onClick={() => update({ threshold: v })}>
                          {v}%
                        </button>
                      ))}
                    </div>
                    <NumberInput id={id} min={1} max={99} value={settings.threshold} onCommit={(n) => update({ threshold: n })} style={{ width: 90 }} aria-label="Other percentage" />
                  </div>
                )}
              </Field>
              <Field label="Pass mark in end-sem alone" aside="%">
                {(id) => (
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <div className="picks">
                      {[0, 30, 35, 40].map((v) => (
                        <button key={v} type="button" className="pick" aria-pressed={settings.minFinalPct === v} onClick={() => update({ minFinalPct: v })}>
                          {v}%
                        </button>
                      ))}
                    </div>
                    <NumberInput id={id} min={0} max={100} value={settings.minFinalPct} onCommit={(n) => update({ minFinalPct: n })} style={{ width: 90 }} aria-label="Other percentage" />
                  </div>
                )}
              </Field>
            </div>
            <Field label="Grade scale">{() => <ScaleEditor />}</Field>
          </Section>

          <Section id="focus" title="Focus & planning">
            <Field label="Realistic study time per day" hint="Outside class. The planner packs work into this.">
              {(id) => <DurationPicker id={id} value={settings.dailyCapacityMin} onChange={(v) => update({ dailyCapacityMin: Math.max(15, v) })} presets={[60, 120, 180, 240, 300]} />}
            </Field>
            <div className="stack">
              <Field label="Focus length" aside="minutes">
                {(id) => (
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <div className="picks">
                      {[25, 45, 50, 90].map((v) => (
                        <button key={v} type="button" className="pick" aria-pressed={settings.focusMin === v} onClick={() => update({ focusMin: v })}>
                          {v}m
                        </button>
                      ))}
                    </div>
                    <NumberInput id={id} min={5} max={180} value={settings.focusMin} onCommit={(n) => update({ focusMin: Math.round(n) })} style={{ width: 80 }} aria-label="Other length" />
                  </div>
                )}
              </Field>
              <Field label="Break length" aside="minutes">
                {(id) => (
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <div className="picks">
                      {[5, 10, 15].map((v) => (
                        <button key={v} type="button" className="pick" aria-pressed={settings.breakMin === v} onClick={() => update({ breakMin: v })}>
                          {v}m
                        </button>
                      ))}
                    </div>
                    <NumberInput id={id} min={1} max={60} value={settings.breakMin} onCommit={(n) => update({ breakMin: Math.round(n) })} style={{ width: 80 }} aria-label="Other length" />
                  </div>
                )}
              </Field>
            </div>
            <div className={styles.toggleRow}>
              <div>
                <strong>Chime when a session ends</strong>
                <p className="muted">A soft two-note bell. Notifications also show if you allow them.</p>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <Button size="sm" variant="ghost" iconOnly aria-label="Play chime" onClick={() => chime()}>
                  <SpeakerHigh size={16} />
                </Button>
                <Switch checked={settings.sound} onChange={(v) => update({ sound: v })} label="Chime when a session ends" />
              </div>
            </div>
          </Section>

          <Section id="appearance" title="Appearance">
            <Field label="Theme">
              {() => (
                <Segmented<ThemePref>
                  label="Theme"
                  value={settings.theme}
                  onChange={(v) => update({ theme: v })}
                  options={[
                    { value: 'system', label: 'Match device' },
                    { value: 'light', label: 'Paper' },
                    { value: 'dark', label: 'Desk lamp' },
                  ]}
                />
              )}
            </Field>
          </Section>

          <Section id="data" title="Your data" hint="No account and no server. Everything lives in this browser’s storage.">
            <div className={styles.dataGrid}>
              <div className={styles.dataItem}>
                <strong>Back up</strong>
                <p>Download everything as a JSON file.</p>
                <Button icon={<DownloadSimple size={16} />} onClick={exportData}>
                  Export backup
                </Button>
              </div>
              <div className={styles.dataItem}>
                <strong>Restore</strong>
                <p>Load a backup, from this or another device.</p>
                <Button icon={<UploadSimple size={16} />} onClick={() => fileInput.current?.click()}>
                  Import backup
                </Button>
                <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
              </div>
              <div className={styles.dataItem}>
                <strong>Sample semester</strong>
                <p>Replace your data with a demo student’s.</p>
                <Button onClick={() => setConfirm('demo')}>Load sample data</Button>
              </div>
              <div className={styles.dataItem}>
                <strong>Start over</strong>
                <p>Wipe everything and go back to setup.</p>
                <Button variant="danger" onClick={() => setConfirm('reset')}>
                  Reset everything
                </Button>
              </div>
            </div>
          </Section>

          <p className={styles.about}>
            Benchmate v1.0 · made for students who have better things to do than maths about attendance.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={!!pendingImport}
        onClose={() => setPendingImport(null)}
        title="Replace your data with this backup?"
        body={
          pendingImport && (
            <>
              It has {pendingImport.subjects.length} subjects, {pendingImport.tasks.length} tasks and {pendingImport.topics.length} topics. What’s
              here now will be replaced. Export first if you’re unsure.
            </>
          )
        }
        confirmLabel="Replace"
        onConfirm={() => {
          if (!pendingImport) return
          replaceData(pendingImport)
          toast('Backup restored', { tone: 'good' })
          navigate('/')
        }}
      />
      <ConfirmDialog
        open={confirm === 'demo'}
        onClose={() => setConfirm(null)}
        title="Load the sample semester?"
        body="Your current subjects, tasks and everything else will be replaced with demo data. Export a backup first if you want to keep it."
        confirmLabel="Load sample"
        onConfirm={() => {
          replaceData(demoData(settings.name || 'Sam'))
          toast('Sample semester loaded')
          navigate('/')
        }}
      />
      <ConfirmDialog
        open={confirm === 'reset'}
        onClose={() => setConfirm(null)}
        title="Reset everything?"
        body="This deletes all your subjects, attendance, tasks, topics, doubts and sessions from this browser. It can’t be undone."
        confirmLabel="Delete everything"
        onConfirm={() => {
          resetAll()
          navigate('/welcome')
        }}
      />
    </div>
  )
}
