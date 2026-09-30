import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { useStore } from './store/store'

const page = <T extends Record<string, unknown>>(load: () => Promise<T>, name: keyof T) =>
  lazy(() => load().then((m) => ({ default: m[name] as ComponentType })))

const Welcome = page(() => import('./pages/Welcome/Welcome'), 'Welcome')
const Today = page(() => import('./pages/Today/Today'), 'Today')
const Planner = page(() => import('./pages/Planner/Planner'), 'Planner')
const Focus = page(() => import('./pages/Focus/Focus'), 'Focus')
const Timetable = page(() => import('./pages/Timetable/Timetable'), 'Timetable')
const Attendance = page(() => import('./pages/Attendance/Attendance'), 'Attendance')
const Subjects = page(() => import('./pages/Subjects/Subjects'), 'Subjects')
const SubjectDetail = page(() => import('./pages/Subjects/SubjectDetail'), 'SubjectDetail')
const Memory = page(() => import('./pages/Memory/Memory'), 'Memory')
const Doubts = page(() => import('./pages/Doubts/Doubts'), 'Doubts')
const Grades = page(() => import('./pages/Grades/Grades'), 'Grades')
const Recap = page(() => import('./pages/Recap/Recap'), 'Recap')
const Settings = page(() => import('./pages/Settings/Settings'), 'Settings')
const NotFound = page(() => import('./pages/NotFound'), 'NotFound')

function RequireSetup({ children }: { children: ReactNode }) {
  const onboarded = useStore((s) => s.onboarded)
  return onboarded ? children : <Navigate to="/welcome" replace />
}

export function App() {
  return (
    <Routes>
      <Route
        path="/welcome"
        element={
          <Suspense fallback={null}>
            <Welcome />
          </Suspense>
        }
      />
      <Route
        element={
          <RequireSetup>
            <AppShell />
          </RequireSetup>
        }
      >
        <Route index element={<Today />} />
        <Route path="planner" element={<Planner />} />
        <Route path="focus" element={<Focus />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="subjects" element={<Subjects />} />
        <Route path="subjects/:id" element={<SubjectDetail />} />
        <Route path="memory" element={<Memory />} />
        <Route path="doubts" element={<Doubts />} />
        <Route path="grades" element={<Grades />} />
        <Route path="recap" element={<Recap />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
