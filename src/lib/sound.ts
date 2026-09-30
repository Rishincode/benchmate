let ctx: AudioContext | null = null

/** A soft two-note desk-bell chime, synthesised so there's no audio file to load. */
export function chime(kind: 'focus-end' | 'break-end' = 'focus-end') {
  try {
    ctx ??= new AudioContext()
    const notes = kind === 'focus-end' ? [880, 1318.5] : [659.25, 523.25]
    const t0 = ctx.currentTime
    notes.forEach((freq, i) => {
      const osc = ctx!.createOscillator()
      const gain = ctx!.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = t0 + i * 0.18
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1)
      osc.connect(gain).connect(ctx!.destination)
      osc.start(start)
      osc.stop(start + 1.2)
    })
  } catch {
    // Audio is a nicety; ignore browsers that block it.
  }
}

export function notify(title: string, body: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  if (document.visibilityState === 'visible') return
  try {
    new Notification(title, { body, icon: `${import.meta.env.BASE_URL}favicon.svg`, tag: 'benchmate-timer' })
  } catch {
    // Some platforms only allow notifications from a service worker.
  }
}
