// localStorage for the Daily Puzzle: today's game (so a submitted round stays submitted) and streaks.
import type { CategoryId, Puzzle } from '@/engine/types'

const KEYS = {
  SESSION: 'numbercrunch_daily',
  STATS: 'numbercrunch_stats',
  HISTORY: 'numbercrunch_history',
} as const

export interface RoundRecord {
  digits: number[]
  correct: boolean
  /** Time on the round, for the soft time stat. */
  ms: number
  /** Rule Card opened before answering (doesn't change the score; for answer data). Absent in older saves. */
  ruleCard?: boolean
  /** Practice Timed Mode: the 20 seconds ran out (scores 0). */
  timedOut?: boolean
}

export interface DailySession {
  version: 1
  date: string
  /** Stored so a resumed game never depends on the generator staying unchanged. */
  puzzles: Puzzle[]
  results: (RoundRecord | null)[]
  /** Round on screen; puzzles.length = the summary. */
  current: number
}

export interface PlayerStats {
  streak: number
  longestStreak: number
  played: number
  perfect: number
  lastPlayedDate: string | null
}

export function saveSession(session: DailySession): void {
  try {
    localStorage.setItem(KEYS.SESSION, JSON.stringify(session))
  } catch {
    // localStorage may be unavailable (private mode, quota)
  }
}

export function loadSession(date: string): DailySession | null {
  try {
    const raw = localStorage.getItem(KEYS.SESSION)
    if (!raw) return null
    const session = JSON.parse(raw) as DailySession
    return session.version === 1 && session.date === date ? session : null
  } catch {
    return null
  }
}

const DEFAULT_STATS: PlayerStats = {
  streak: 0,
  longestStreak: 0,
  played: 0,
  perfect: 0,
  lastPlayedDate: null,
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(KEYS.STATS)
    return raw ? { ...DEFAULT_STATS, ...JSON.parse(raw) } : { ...DEFAULT_STATS }
  } catch {
    return { ...DEFAULT_STATS }
  }
}

// ── Score per day, for the end screen's last 7 days ─────────────────────────
export interface DayResult {
  score: number
  total: number
}

/** This device's finished dailies: 'YYYY-MM-DD' → score. */
export function loadHistory(): Record<string, DayResult> {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function saveDayResult(date: string, score: number, total: number): void {
  const history = loadHistory()
  history[date] = { score, total }
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(history))
  } catch {}
}

/** Counts a finished daily once per date; the streak is consecutive UTC days. */
export function recordCompletion(date: string, score: number, total: number): PlayerStats {
  saveDayResult(date, score, total)
  const stats = loadStats()
  if (stats.lastPlayedDate === date) return stats
  stats.streak = stats.lastPlayedDate === previousDay(date) ? stats.streak + 1 : 1
  stats.longestStreak = Math.max(stats.longestStreak, stats.streak)
  stats.played += 1
  if (score === total) stats.perfect += 1
  stats.lastPlayedDate = date
  try {
    localStorage.setItem(KEYS.STATS, JSON.stringify(stats))
  } catch {}
  return stats
}

/** Streak shown before today's game is done: it lapses once a day is missed. */
export function liveStreak(stats: PlayerStats, today: string): number {
  const last = stats.lastPlayedDate
  return last === today || last === previousDay(today) ? stats.streak : 0
}

export function previousDay(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)
}

// ── Practice (never touches the daily streak) ────────────────────────────────
const PRACTICE_KEYS = {
  STATS: 'numbercrunch_practice_stats',
  OPTIONS: 'numbercrunch_practice_options',
} as const

export interface PracticeStats {
  rounds: number
  correct: number
  bestMarathon: number
  bestMarathonHard: number
}

export interface PracticeSettings {
  category: CategoryId | null
  hard: boolean
  marathon: boolean
  timed: boolean
}

const DEFAULT_PRACTICE_STATS: PracticeStats = {
  rounds: 0,
  correct: 0,
  bestMarathon: 0,
  bestMarathonHard: 0,
}
export const DEFAULT_PRACTICE_SETTINGS: PracticeSettings = {
  category: null,
  hard: false,
  marathon: false,
  timed: false,
}

function readJson<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback }
  } catch {
    return { ...fallback }
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

export const loadPracticeStats = () => readJson(PRACTICE_KEYS.STATS, DEFAULT_PRACTICE_STATS)
export const savePracticeStats = (stats: PracticeStats) => writeJson(PRACTICE_KEYS.STATS, stats)
/** Last options chosen, so Practice opens where the player left it. */
export const loadPracticeSettings = () => readJson(PRACTICE_KEYS.OPTIONS, DEFAULT_PRACTICE_SETTINGS)
export const savePracticeSettings = (s: PracticeSettings) => writeJson(PRACTICE_KEYS.OPTIONS, s)
