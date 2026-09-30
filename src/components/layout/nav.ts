import {
  Books,
  Brain,
  CalendarDots,
  Chair,
  GearSix,
  House,
  ListChecks,
  Target,
  Timer,
  type Icon,
} from '@phosphor-icons/react'

export interface NavItem {
  to: string
  label: string
  icon: Icon
  /** Shown in the command palette. */
  keywords?: string
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const NAV: NavGroup[] = [
  {
    title: 'Daily',
    items: [
      { to: '/', label: 'Today', icon: House, keywords: 'home dashboard' },
      { to: '/planner', label: 'Planner', icon: ListChecks, keywords: 'tasks assignments deadlines crunch' },
      { to: '/focus', label: 'Focus', icon: Timer, keywords: 'pomodoro timer study session' },
    ],
  },
  {
    title: 'Classes',
    items: [
      { to: '/timetable', label: 'Timetable', icon: CalendarDots, keywords: 'schedule classes week' },
      { to: '/attendance', label: 'Bunk budget', icon: Chair, keywords: 'attendance skip bunk percentage' },
      { to: '/subjects', label: 'Subjects', icon: Books, keywords: 'courses' },
    ],
  },
  {
    title: 'Exam prep',
    items: [
      { to: '/memory', label: 'Fade map', icon: Brain, keywords: 'memory revision forgetting topics review syllabus' },
      { to: '/grades', label: 'Marks needed', icon: Target, keywords: 'grades sgpa internal marks target' },
    ],
  },
]

export const SETTINGS_ITEM: NavItem = { to: '/settings', label: 'Settings', icon: GearSix, keywords: 'preferences backup theme' }

export const ALL_NAV: NavItem[] = [...NAV.flatMap((g) => g.items), SETTINGS_ITEM]

export const MOBILE_PRIMARY = ['/', '/planner', '/focus', '/attendance']
