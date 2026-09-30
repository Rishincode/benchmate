import { useEffect } from 'react'
import { fmtClock, fmtMin } from '../../lib/dates'
import { chime, notify } from '../../lib/sound'
import { baseTitle } from '../../store/title'
import { timerElapsed, useStore } from '../../store/store'
import { toast } from '../../store/toast'

const LOCK_KEY = 'benchmate:phase-done'

/**
 * Lives in the app shell so the focus timer keeps working on every page —
 * and catches up correctly if the tab was asleep or closed.
 */
export function TimerWatcher() {
  const running = useStore((s) => s.timer.running)

  useEffect(() => {
    const check = () => {
      const { timer, settings, completePhase } = useStore.getState()
      if (timer.phase === 'idle') {
        document.title = baseTitle()
        return
      }
      const left = timer.durationSec - timerElapsed(timer)
      document.title = `${fmtClock(left)} · ${timer.phase === 'break' ? 'Break' : 'Focus'} — Benchmate`
      if (!timer.running || left > 0) return

      // With several tabs open, only the first one to notice logs the session.
      const phaseId = `${timer.phase}:${timer.sessionStart ?? timer.segmentStart}`
      try {
        if (localStorage.getItem(LOCK_KEY) === phaseId) return
        localStorage.setItem(LOCK_KEY, phaseId)
      } catch {
        // Storage unavailable: nothing to coordinate with.
      }

      const finished = completePhase()
      if (finished === 'focus') {
        if (settings.sound) chime('focus-end')
        notify('Session done', `${fmtMin(timer.durationSec / 60)} logged. Take a ${settings.breakMin}-minute break.`)
        toast(`Nice — ${fmtMin(timer.durationSec / 60)} logged. Break time.`, { tone: 'good' })
      } else if (finished === 'break') {
        if (settings.sound) chime('break-end')
        notify('Break’s over', 'Ready for another round?')
        toast('Break’s over. Back to it when you’re ready.')
      }
    }
    check()
    if (!running) return
    const id = window.setInterval(check, 500)
    return () => window.clearInterval(id)
  }, [running])

  return null
}
