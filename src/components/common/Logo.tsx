/** Two people on a bench — one of them is you, the other is the app. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--marker)" />
      <circle cx="11.5" cy="11" r="3.4" fill="#1b1a17" />
      <circle cx="20.5" cy="11" r="3.4" fill="none" stroke="#1b1a17" strokeWidth="2" />
      <rect x="6" y="17.5" width="20" height="3.2" rx="1.6" fill="#1b1a17" />
      <rect x="8.5" y="20" width="2.6" height="6" rx="1.2" fill="#1b1a17" />
      <rect x="20.9" y="20" width="2.6" height="6" rx="1.2" fill="#1b1a17" />
    </svg>
  )
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} />
      <span style={{ fontWeight: 800, fontSize: size * 0.62, letterSpacing: '-0.035em' }}>benchmate</span>
    </span>
  )
}
