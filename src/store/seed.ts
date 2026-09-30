import { addDays } from 'date-fns'
import { addDaysKey, fromKey, isoWeekday, toKey, todayKey } from '../lib/dates'
import { DEFAULT_SCALE } from '../lib/grades'
import { uid } from '../lib/id'
import { nextStability } from '../lib/retention'
import type {
  AppData,
  AttendanceMark,
  ClassKind,
  ClassSlot,
  Doubt,
  FocusSession,
  RecallGrade,
  Subject,
  SubjectColor,
  Task,
  TaskKind,
  Topic,
} from '../lib/types'

/**
 * A believable 5th-semester CSE student, about halfway through the term.
 * Everything is relative to today so the demo always looks "live".
 */
export function demoData(name = 'Sam'): AppData {
  const today = todayKey()
  const now = Date.now()
  const at = (daysAgo: number, hour = 20, min = 0) => {
    const d = addDays(fromKey(today), -daysAgo)
    d.setHours(hour, min, 0, 0)
    return d.toISOString()
  }

  // ── Subjects ────────────────────────────────────────────────────────────
  const mk = (
    code: string,
    name: string,
    color: SubjectColor,
    credits: number,
    faculty: string,
    base: [number, number],
    examIn: number,
    marks: [number | null, number | null, number | null, number | null],
  ): Subject => ({
    id: uid(),
    code,
    name,
    color,
    credits,
    faculty,
    baseHeld: base[0],
    baseAttended: base[1],
    examDate: addDaysKey(today, examIn),
    finalMax: 60,
    assessments: [
      { id: uid(), name: 'Internal test 1', max: 15, scored: marks[0] },
      { id: uid(), name: 'Internal test 2', max: 15, scored: marks[1] },
      { id: uid(), name: 'Assignments', max: 5, scored: marks[2] },
      { id: uid(), name: 'Quiz / Lab', max: 5, scored: marks[3] },
    ],
    createdAt: at(60),
  })

  const dbms = mk('DBMS', 'Database Management Systems', 'cobalt', 4, 'Dr. Meera Rao', [30, 27], 15, [13, null, 5, 4])
  const cn = mk('CN', 'Computer Networks', 'tomato', 4, 'Prof. Arjun Menon', [31, 24], 16, [10, null, 4, 3])
  const os = mk('OS', 'Operating Systems', 'leaf', 4, 'Dr. Sunita Iyer', [31, 22], 17, [8, null, 3, null])
  const daa = mk('DAA', 'Design & Analysis of Algorithms', 'grape', 3, 'Prof. K. Nair', [24, 21], 18, [14, null, 5, 5])
  const se = mk('SE', 'Software Engineering', 'marigold', 3, 'Dr. Fatima Sheikh', [22, 18], 19, [11, null, 4, 4])
  const ps = mk('PS', 'Probability & Statistics', 'teal', 3, 'Prof. R. Das', [22, 17], 20, [9, null, 3, 4])
  const subjects = [dbms, cn, os, daa, se, ps]

  // ── Timetable ───────────────────────────────────────────────────────────
  const slot = (
    s: Subject,
    weekday: number,
    start: string,
    end: string,
    room: string,
    kind: ClassKind = 'lecture',
  ): ClassSlot => ({ id: uid(), subjectId: s.id, weekday, start, end, room, kind })

  const slots: ClassSlot[] = [
    slot(dbms, 1, '09:00', '09:50', 'LH-204'),
    slot(cn, 1, '10:00', '10:50', 'LH-204'),
    slot(os, 1, '11:10', '12:00', 'LH-204'),
    slot(dbms, 1, '13:30', '16:00', 'DB Lab 2', 'lab'),
    slot(daa, 2, '09:00', '09:50', 'LH-201'),
    slot(se, 2, '10:00', '10:50', 'LH-201'),
    slot(ps, 2, '11:10', '12:00', 'LH-201'),
    slot(cn, 2, '12:10', '13:00', 'LH-201'),
    slot(cn, 2, '14:00', '16:30', 'Networks Lab', 'lab'),
    slot(os, 3, '09:00', '09:50', 'LH-204'),
    slot(dbms, 3, '10:00', '10:50', 'LH-204'),
    slot(daa, 3, '11:10', '12:00', 'LH-204'),
    slot(ps, 3, '12:10', '13:00', 'LH-204'),
    slot(se, 3, '14:00', '14:50', 'Seminar Hall'),
    slot(cn, 4, '09:00', '09:50', 'LH-202'),
    slot(os, 4, '10:00', '10:50', 'LH-202'),
    slot(se, 4, '11:10', '12:00', 'LH-202'),
    slot(daa, 4, '12:10', '13:00', 'LH-202'),
    slot(os, 4, '14:00', '16:30', 'OS Lab', 'lab'),
    slot(ps, 5, '09:00', '09:50', 'LH-204'),
    slot(dbms, 5, '10:00', '10:50', 'LH-204'),
    slot(cn, 5, '11:10', '12:00', 'LH-204'),
    slot(os, 5, '12:10', '13:00', 'LH-204'),
    slot(daa, 5, '14:00', '14:50', 'Tutorial Room 3', 'tutorial'),
    slot(se, 6, '09:00', '09:50', 'LH-201'),
    slot(ps, 6, '10:00', '10:50', 'LH-201'),
  ]

  // ── Attendance for the last week (today is left for the user to mark) ──
  const marks: AttendanceMark[] = []
  const skipPattern = new Set([2, 5, 9, 14, 17])
  let n = 0
  for (let back = 7; back >= 1; back--) {
    const d = addDays(fromKey(today), -back)
    const key = toKey(d)
    for (const s of slots.filter((x) => x.weekday === isoWeekday(d))) {
      n += 1
      marks.push({
        id: uid(),
        subjectId: s.subjectId,
        slotId: s.id,
        date: key,
        status: skipPattern.has(n) ? 'absent' : 'present',
        createdAt: at(back, 17),
      })
    }
  }

  // ── Tasks ───────────────────────────────────────────────────────────────
  const task = (
    title: string,
    s: Subject,
    kind: TaskKind,
    dueIn: number,
    estimateMin: number,
    extra: Partial<Task> = {},
  ): Task => ({
    id: uid(),
    title,
    subjectId: s.id,
    kind,
    due: addDaysKey(today, dueIn),
    estimateMin,
    trackedMin: 0,
    done: false,
    createdAt: at(Math.max(1, 10 - dueIn), 18),
    ...extra,
  })

  const done = (
    title: string,
    s: Subject,
    kind: TaskKind,
    doneAgo: number,
    estimateMin: number,
    actualMin: number,
  ): Task =>
    task(title, s, kind, -doneAgo, estimateMin, {
      done: true,
      doneAt: at(doneAgo, 22),
      actualMin,
      trackedMin: actualMin,
      createdAt: at(doneAgo + 6, 18),
    })

  const erTask = task('Assignment 3 — ER to relational mapping', dbms, 'assignment', 2, 120, {
    trackedMin: 40,
    notes: 'Q4 needs the weak entity example from Korth ch. 6.',
  })
  const osProject = task('Mini-project: CPU scheduler simulator', os, 'project', 16, 600, {
    trackedMin: 90,
    notes: 'FCFS, SJF, RR done on paper. Gantt chart view left.',
  })
  const daaSet = task('Problem set 4 — dynamic programming', daa, 'assignment', 9, 180)
  const tasks: Task[] = [
    erTask,
    task('Lab record: experiments 5–7', cn, 'lab', 5, 150),
    osProject,
    daaSet,
    task('Case study report (group of 4)', se, 'project', 12, 240, {
      notes: 'I own sections 3 & 4 — use-case diagrams + SRS table.',
    }),
    task('Tutorial sheet 4', ps, 'assignment', 1, 60),
    task('Revise normalization for internal 2', dbms, 'exam', 14, 180),
    task('Read chapter 5 — transport layer', cn, 'reading', 6, 90),
    task('Submit OS lab observation', os, 'lab', -1, 45),
    task('Revise deadlocks + Banker’s', os, 'exam', 15, 120),
    done('Assignment 2 — SQL queries', dbms, 'assignment', 12, 90, 130),
    done('Lab record: experiments 1–4', cn, 'lab', 16, 90, 165),
    done('Problem set 3 — greedy', daa, 'assignment', 9, 120, 160),
    done('Read chapter 4 — network layer', cn, 'reading', 7, 60, 55),
    done('Lab observation — process creation', os, 'lab', 11, 45, 80),
    done('Tutorial sheet 3', ps, 'assignment', 5, 60, 95),
    done('Read SRS template notes', se, 'reading', 13, 45, 40),
    done('Lab record — SQL joins', dbms, 'lab', 4, 60, 105),
    done('Assignment 1 — requirement elicitation', se, 'assignment', 20, 45, 50),
    done('Read CLRS 15.1–15.3', daa, 'reading', 3, 30, 35),
  ]

  // ── Topics & review history ─────────────────────────────────────────────
  const topics: Topic[] = []
  /** history: [daysAgo, grade][] oldest first */
  const topic = (s: Subject, unit: string, name: string, history: [number, RecallGrade][] = []) => {
    let stability = 1
    let last: string | null = null
    const reviews = history.map(([ago, grade]) => {
      const iso = at(ago, 21, 30)
      const r = last ? Math.exp(-(Date.parse(iso) - Date.parse(last)) / 86_400_000 / stability) : null
      stability = Math.round(nextStability(stability, grade, r) * 100) / 100
      last = iso
      return { at: iso, grade }
    })
    topics.push({
      id: uid(),
      subjectId: s.id,
      unit,
      name,
      stability,
      lastReviewed: last,
      reviews,
      createdAt: at(55),
    })
  }

  topic(dbms, 'Unit 1 · Foundations', 'ER model', [[40, 2], [28, 2], [12, 3]])
  topic(dbms, 'Unit 1 · Foundations', 'Relational model', [[38, 2], [20, 2], [6, 2]])
  topic(dbms, 'Unit 1 · Foundations', 'Keys & constraints', [[38, 3], [10, 3]])
  topic(dbms, 'Unit 2 · SQL', 'DDL & DML', [[30, 3], [14, 3]])
  topic(dbms, 'Unit 2 · SQL', 'Joins', [[28, 1], [21, 2], [4, 2]])
  topic(dbms, 'Unit 2 · SQL', 'Nested subqueries', [[25, 1], [9, 2]])
  topic(dbms, 'Unit 2 · SQL', 'Views & triggers', [[18, 2], [5, 1]])
  topic(dbms, 'Unit 3 · Design', 'Functional dependencies', [[9, 1], [3, 2]])
  topic(dbms, 'Unit 3 · Design', '1NF, 2NF, 3NF', [[8, 2], [2, 2]])
  topic(dbms, 'Unit 3 · Design', 'BCNF', [[6, 0]])
  topic(dbms, 'Unit 3 · Design', 'Lossless decomposition')
  topic(dbms, 'Unit 4 · Transactions', 'ACID properties')
  topic(dbms, 'Unit 4 · Transactions', 'Serializability')

  topic(cn, 'Unit 1 · Data link', 'OSI vs TCP/IP', [[45, 2], [30, 3], [8, 3]])
  topic(cn, 'Unit 1 · Data link', 'Framing', [[35, 2], [15, 2], [4, 3]])
  topic(cn, 'Unit 1 · Data link', 'CRC error detection', [[33, 1], [26, 2], [2, 2]])
  topic(cn, 'Unit 1 · Data link', 'Sliding window protocols', [[24, 1], [11, 1], [5, 2]])
  topic(cn, 'Unit 2 · Network layer', 'IPv4 addressing', [[18, 2], [7, 3]])
  topic(cn, 'Unit 2 · Network layer', 'Subnetting', [[16, 1], [9, 2], [1, 2]])
  topic(cn, 'Unit 2 · Network layer', 'Routing algorithms', [[12, 2], [4, 2]])
  topic(cn, 'Unit 2 · Network layer', 'IPv6')
  topic(cn, 'Unit 3 · Transport', 'TCP handshake')
  topic(cn, 'Unit 3 · Transport', 'Congestion control')

  topic(os, 'Unit 1 · Processes', 'Process states & PCB', [[42, 2], [25, 2], [8, 3]])
  topic(os, 'Unit 1 · Processes', 'Threads', [[36, 2], [20, 2], [9, 2]])
  topic(os, 'Unit 1 · Processes', 'CPU scheduling', [[30, 2], [15, 3], [2, 3]])
  topic(os, 'Unit 2 · Concurrency', 'Critical section problem', [[20, 1], [13, 2], [3, 2]])
  topic(os, 'Unit 2 · Concurrency', 'Semaphores', [[17, 1], [7, 1]])
  topic(os, 'Unit 2 · Concurrency', 'Deadlocks', [[10, 0], [5, 1], [1, 2]])
  topic(os, 'Unit 2 · Concurrency', 'Banker’s algorithm')
  topic(os, 'Unit 3 · Memory', 'Paging')
  topic(os, 'Unit 3 · Memory', 'Page replacement')

  topic(daa, 'Unit 1 · Basics', 'Asymptotic notation', [[50, 2], [35, 3], [14, 3]])
  topic(daa, 'Unit 1 · Basics', 'Master theorem', [[40, 1], [22, 2], [7, 2]])
  topic(daa, 'Unit 2 · Techniques', 'Divide & conquer', [[30, 2], [16, 2], [6, 2]])
  topic(daa, 'Unit 2 · Techniques', 'Greedy algorithms', [[20, 2], [9, 3]])
  topic(daa, 'Unit 2 · Techniques', 'Dynamic programming', [[6, 1], [3, 1]])
  topic(daa, 'Unit 3 · Graphs', 'Shortest paths')
  topic(daa, 'Unit 3 · Graphs', 'NP-completeness')

  topic(se, 'Unit 1 · Process', 'SDLC models', [[40, 3], [20, 3]])
  topic(se, 'Unit 1 · Process', 'Agile & Scrum', [[25, 2], [10, 2], [3, 3]])
  topic(se, 'Unit 2 · Requirements', 'SRS structure', [[14, 2], [5, 2]])
  topic(se, 'Unit 2 · Requirements', 'Use-case diagrams', [[4, 2]])
  topic(se, 'Unit 3 · Quality', 'Testing levels')

  topic(ps, 'Unit 1 · Probability', 'Axioms & counting', [[44, 2], [28, 2], [10, 3]])
  topic(ps, 'Unit 1 · Probability', 'Bayes’ theorem', [[30, 1], [19, 2], [6, 3]])
  topic(ps, 'Unit 2 · Distributions', 'Random variables', [[21, 2], [8, 2]])
  topic(ps, 'Unit 2 · Distributions', 'Binomial & Poisson', [[13, 1], [4, 2]])
  topic(ps, 'Unit 2 · Distributions', 'Normal distribution')

  const findTopic = (name: string) => topics.find((t) => t.name === name)?.id

  // ── Doubts ──────────────────────────────────────────────────────────────
  const doubt = (d: Omit<Doubt, 'id'>): Doubt => ({ id: uid(), ...d })
  const doubts: Doubt[] = [
    doubt({
      question: 'If BCNF removes more redundancy, why do textbooks still stop at 3NF for most designs?',
      subjectId: dbms.id,
      topicId: findTopic('BCNF'),
      askWho: 'Dr. Meera Rao',
      status: 'open',
      createdAt: at(4, 11),
    }),
    doubt({
      question: 'How is the max window size related to the number of sequence-number bits in Go-Back-N vs Selective Repeat?',
      subjectId: cn.id,
      topicId: findTopic('Sliding window protocols'),
      askWho: 'Rahul (lab partner)',
      status: 'asked',
      createdAt: at(6, 10),
    }),
    doubt({
      question: 'What does Banker’s algorithm do if a process asks for more than its declared maximum?',
      subjectId: os.id,
      topicId: findTopic('Banker’s algorithm'),
      askWho: 'Dr. Sunita Iyer',
      status: 'open',
      createdAt: at(9, 12),
    }),
    doubt({
      question: 'When does the master theorem NOT apply?',
      subjectId: daa.id,
      topicId: findTopic('Master theorem'),
      status: 'cleared',
      answer:
        'When f(n) isn’t polynomially bigger or smaller than n^(log_b a) — e.g. T(n) = 2T(n/2) + n log n. Use a recursion tree instead.',
      createdAt: at(15, 16),
      clearedAt: at(12, 14),
    }),
    doubt({
      question: 'Verification vs validation — which one is testing?',
      subjectId: se.id,
      status: 'cleared',
      answer:
        'Verification = building the product right (reviews, inspections). Validation = building the right product (testing against what the user actually needs).',
      createdAt: at(18, 11),
      clearedAt: at(17, 20),
    }),
    doubt({
      question: 'Why is sample variance divided by n−1 and not n?',
      subjectId: ps.id,
      askWho: 'Prof. R. Das',
      status: 'open',
      createdAt: at(2, 13),
    }),
  ]

  // ── Focus sessions: 3 weeks, sharper late in the evening ────────────────
  const sessions: FocusSession[] = []
  const rotation = [dbms, cn, os, daa, se, ps]
  const linkTask: Record<string, string | undefined> = {
    [dbms.id]: erTask.id,
    [os.id]: osProject.id,
    [daa.id]: daaSet.id,
  }
  for (let back = 20; back >= 0; back--) {
    if (back % 7 === 3) continue // a rest day each week
    const plan: [number, number, 1 | 2 | 3][] =
      back === 0
        ? [[9, 25, 2]]
        : back % 3 === 0
          ? [[16, 25, 1], [21, 50, 3], [22, 25, 3]]
          : back % 2
            ? [[7, 25, 2], [20, 50, 2], [22, 25, 3]]
            : [[14, 25, 1], [21, 50, 3]]
    plan.forEach(([hour, minutes, rating], i) => {
      const s = rotation[(back + i) % rotation.length]
      const startedAt = at(back, hour, 10)
      if (Date.parse(startedAt) > now) return
      sessions.push({
        id: uid(),
        startedAt,
        endedAt: new Date(Date.parse(startedAt) + minutes * 60_000).toISOString(),
        minutes,
        subjectId: s.id,
        taskId: back < 6 ? linkTask[s.id] : undefined,
        rating,
      })
    })
  }

  // Tracked time on open tasks comes from the sessions linked to them.
  for (const t of tasks) {
    if (t.done) continue
    const logged = sessions.filter((x) => x.taskId === t.id).reduce((a, x) => a + x.minutes, 0)
    if (logged) t.trackedMin = logged
  }

  return {
    subjects,
    slots,
    marks,
    tasks,
    topics,
    doubts,
    sessions,
    parked: [
      { id: uid(), text: 'Reply to Aditi about fest volunteering', createdAt: at(1, 21) },
      { id: uid(), text: 'Check if library has Forouzan 5th ed.', createdAt: at(1, 22) },
    ],
    settings: {
      name,
      college: 'B.Tech CSE · Semester 5',
      branch: 'cse',
      year: 3,
      semesterStart: addDaysKey(today, -63),
      semesterEnd: addDaysKey(today, 63),
      holidays: [addDaysKey(today, 20), addDaysKey(today, 21)],
      threshold: 75,
      dailyCapacityMin: 180,
      minFinalPct: 35,
      gradeScale: DEFAULT_SCALE,
      theme: 'system',
      focusMin: 25,
      breakMin: 5,
      sound: true,
    },
    onboarded: true,
  }
}
