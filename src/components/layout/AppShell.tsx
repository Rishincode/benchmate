import clsx from 'clsx'
import { DotsNine, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { Suspense, useMemo } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { daysBetween } from '../../lib/dates'
import { REVIEW_AT } from '../../lib/retention'
import { needsStartToday, useAttendance, useTaskViews, useToday, useTopicViews } from '../../store/hooks'
import { useStore } from '../../store/store'
import { useUI } from '../../store/ui'
import { LogoMark } from '../common/Logo'
import { CommandPalette } from '../global/CommandPalette'
import { GlobalDialogs } from '../global/GlobalDialogs'
import { TimerWatcher } from '../global/TimerWatcher'
import { Modal } from '../ui/Modal'
import { Toaster } from '../ui/Toaster'
import { ALL_NAV, MOBILE_PRIMARY, NAV, SETTINGS_ITEM, type NavItem } from './nav'
import { TimerPill } from './TimerPill'
import styles from './AppShell.module.css'

function useNavBadges(): Record<string, { n: number; tone?: 'bad' }> {
  const tasks = useTaskViews()
  const topics = useTopicViews()
  const attendance = useAttendance()
  const doubts = useStore((s) => s.doubts)
  const today = useToday()
  return useMemo(() => {
    const danger = [...attendance.values()].filter((a) => a.health === 'danger').length
    return {
      '/planner': { n: tasks.filter((t) => needsStartToday(t, today)).length },
      '/memory': { n: topics.filter((t) => t.r !== null && t.r < REVIEW_AT).length },
      '/doubts': { n: doubts.filter((d) => d.status !== 'cleared').length },
      '/attendance': { n: danger, tone: 'bad' },
    }
  }, [tasks, topics, attendance, doubts, today])
}

function useSemester() {
  const { semesterStart, semesterEnd } = useStore((s) => s.settings)
  const today = useToday()
  const total = Math.max(1, Math.ceil((daysBetween(semesterStart, semesterEnd) + 1) / 7))
  const week = Math.min(total, Math.max(1, Math.floor(daysBetween(semesterStart, today) / 7) + 1))
  const left = daysBetween(today, semesterEnd)
  return { week, total, left, progress: Math.min(1, Math.max(0, daysBetween(semesterStart, today) / Math.max(1, daysBetween(semesterStart, semesterEnd)))) }
}

function NavEntry({ item, badge }: { item: NavItem; badge?: { n: number; tone?: 'bad' } }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) => clsx(styles.link, isActive && styles.linkActive)}
      title={item.label}
    >
      <Icon size={19} className={styles.linkIcon} />
      <span className={styles.linkLabel}>{item.label}</span>
      {badge && badge.n > 0 && (
        <span className={clsx(styles.linkBadge, badge.tone === 'bad' && styles.linkBadgeBad)}>{badge.n}</span>
      )}
    </NavLink>
  )
}

function Sidebar() {
  const badges = useNavBadges()
  const name = useStore((s) => s.settings.name)
  const sem = useSemester()
  const openPalette = useUI((s) => s.openPalette)
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  return (
    <aside className={styles.sidebar} aria-label="Main navigation">
      <NavLink to="/" className={styles.brand} aria-label="Benchmate home">
        <LogoMark size={30} />
        <span className={styles.brandName}>benchmate</span>
      </NavLink>

      <button type="button" className={styles.search} onClick={() => openPalette()}>
        <MagnifyingGlass size={16} />
        <span className={styles.searchLabel}>Add or find anything</span>
        <span className={styles.searchKey}>{isMac ? '⌘K' : 'Ctrl K'}</span>
      </button>

      <nav className={styles.nav}>
        {NAV.map((g) => (
          <div key={g.title} className={styles.group}>
            <div className={styles.groupTitle}>{g.title}</div>
            {g.items.map((item) => (
              <NavEntry key={item.to} item={item} badge={badges[item.to]} />
            ))}
          </div>
        ))}
      </nav>

      <div className={styles.sideFoot}>
        <TimerPill variant="sidebar" />
        <div className={styles.semester} title={`${sem.left} days left in the semester`}>
          <div className={styles.semesterRow}>
            <span>Semester</span>
            <span className="mono">
              Wk {sem.week}/{sem.total}
            </span>
          </div>
          <div className={styles.semesterBar}>
            {Array.from({ length: sem.total }, (_, i) => (
              <span key={i} className={clsx(styles.semesterCell, i < sem.week && styles.semesterCellOn)} />
            ))}
          </div>
        </div>
        <NavLink
          to={SETTINGS_ITEM.to}
          className={({ isActive }) => clsx(styles.me, isActive && styles.meActive)}
          title="Settings"
        >
          <span className={styles.avatar}>{(name || '?').trim().charAt(0).toUpperCase()}</span>
          <span className={styles.meName}>{name || 'You'}</span>
          <SETTINGS_ITEM.icon size={17} className={styles.meIcon} />
        </NavLink>
      </div>
    </aside>
  )
}

function MobileTopBar() {
  const openPalette = useUI((s) => s.openPalette)
  const editTask = useUI((s) => s.editTask)
  return (
    <header className={styles.topbar}>
      <NavLink to="/" className={styles.brand} aria-label="Benchmate home">
        <LogoMark size={28} />
        <span className={styles.brandName}>benchmate</span>
      </NavLink>
      <div className={styles.topActions}>
        <TimerPill variant="topbar" />
        <button type="button" className="icon-btn" aria-label="Search" onClick={() => openPalette()}>
          <MagnifyingGlass size={20} />
        </button>
        <button type="button" className={styles.topAdd} aria-label="New task" onClick={() => editTask()}>
          <Plus size={18} weight="bold" />
        </button>
      </div>
    </header>
  )
}

function MobileNav() {
  const { pathname } = useLocation()
  const setMore = useUI((s) => s.setMore)
  const moreOpen = useUI((s) => s.moreOpen)
  const badges = useNavBadges()
  const primary = ALL_NAV.filter((n) => MOBILE_PRIMARY.includes(n.to))
  const rest = ALL_NAV.filter((n) => !MOBILE_PRIMARY.includes(n.to))
  const moreActive = rest.some((n) => pathname.startsWith(n.to))

  return (
    <>
      <nav className={styles.mnav} aria-label="Main navigation">
        {primary.map((item) => {
          const Icon = item.icon
          const b = badges[item.to]
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => clsx(styles.mlink, isActive && styles.mlinkActive)}
            >
              <span className={styles.mIcon}>
                <Icon size={22} />
                {b && b.n > 0 && <span className={clsx(styles.mDot, b.tone === 'bad' && styles.mDotBad)} />}
              </span>
              <span>{item.label === 'Bunk budget' ? 'Bunks' : item.label}</span>
            </NavLink>
          )
        })}
        <button
          type="button"
          className={clsx(styles.mlink, moreActive && styles.mlinkActive)}
          onClick={() => setMore(true)}
          aria-haspopup="dialog"
        >
          <span className={styles.mIcon}>
            <DotsNine size={22} />
          </span>
          <span>More</span>
        </button>
      </nav>

      <Modal open={moreOpen} onClose={() => setMore(false)} title="Everything else">
        <div className={styles.moreGrid}>
          {rest.map((item) => {
            const Icon = item.icon
            const b = badges[item.to]
            return (
              <NavLink key={item.to} to={item.to} className={styles.moreTile} onClick={() => setMore(false)}>
                <Icon size={22} />
                <span>{item.label}</span>
                {b && b.n > 0 && <span className={styles.linkBadge}>{b.n}</span>}
              </NavLink>
            )
          })}
        </div>
      </Modal>
    </>
  )
}

export function AppShell() {
  const { pathname } = useLocation()
  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <Sidebar />
      <MobileTopBar />
      <main id="main" className={styles.main}>
        <div className={styles.page} key={pathname}>
          <Suspense fallback={<div className={styles.loading} aria-label="Loading" />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <MobileNav />
      <CommandPalette />
      <GlobalDialogs />
      <TimerWatcher />
      <Toaster />
    </div>
  )
}
