import { db, openDatabase } from '@/services/database'
import type { StudySessionRecord, StudyTaskRecord } from '@/types'
import { getPreferences } from './preferences'
import { normalizeTask } from './tasks'

export interface TodayFocusSummary {
  focusSeconds: number
  focusMinutes: number
  sessionsCompleted: number
  tasksCompleted: number
  tasksTotal: number
  goalMinutes: number
  hasActivity: boolean
}

export interface HistoryEntry {
  id: string
  startedAt: number
  endedAt: number | null
  durationSeconds: number
  sessionType: 'focus' | 'break'
  status: StudySessionRecord['status']
  sceneId: string | null
  roomId: string | null
  taskTitle: string | null
}

/** 本地时区的日期键，不用 UTC 截断，避免跨午夜统计错误。 */
export function toDateKey(timestamp: number): string {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getTodayBounds(now = Date.now()): { start: number; end: number } {
  const startOfDay = new Date(now)
  startOfDay.setHours(0, 0, 0, 0)
  return { start: startOfDay.getTime(), end: now }
}

/**
 * 今日统计：只累计 sessionType === 'focus' 且 status === 'completed' 的记录。
 * 休息、中断、暂停区间都不计入专注时间。
 */
export async function getTodayFocus(scopeId: string): Promise<TodayFocusSummary> {
  await openDatabase()
  const { start, end } = getTodayBounds()
  const [sessions, tasks, preferences] = await Promise.all([
    db.studySessions.where('[guestId+startedAt]').between([scopeId, start], [scopeId, end]).toArray(),
    db.studyTasks.where('guestId').equals(scopeId).toArray(),
    getPreferences(scopeId),
  ])

  const completedFocus = sessions.filter(
    (session) => session.sessionType === 'focus' && session.status === 'completed',
  )
  const focusSeconds = completedFocus.reduce(
    (total, session) => total + (session.durationSeconds || session.durationSec || 0),
    0,
  )
  const normalizedTasks = tasks.map(normalizeTask)
  const todayTasks = normalizedTasks.filter((task) => task.createdAt >= start && task.createdAt <= end)

  return {
    focusSeconds,
    focusMinutes: Math.round(focusSeconds / 60),
    sessionsCompleted: completedFocus.length,
    tasksCompleted: todayTasks.filter(
      (task) => task.status === 'completed' && (task.completedAt ?? 0) >= start && (task.completedAt ?? 0) <= end,
    ).length,
    tasksTotal: todayTasks.length,
    goalMinutes: preferences.dailyGoalMinutes,
    hasActivity: sessions.length > 0 || todayTasks.length > 0,
  }
}

/** 学习历史：按本地日期筛选，关联任务标题，保留所有真实记录（含中断与休息）。 */
export async function getHistory(scopeId: string, dateKey?: string): Promise<HistoryEntry[]> {
  await openDatabase()
  const [sessions, tasks] = await Promise.all([
    db.studySessions.where('guestId').equals(scopeId).toArray(),
    db.studyTasks.where('guestId').equals(scopeId).toArray(),
  ])
  const taskTitles = new Map<string, string>(
    tasks.map((task: StudyTaskRecord) => [task.id, normalizeTask(task).title]),
  )

  return sessions
    .filter((session) => !dateKey || toDateKey(session.startedAt) === dateKey)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((session) => ({
      id: session.id,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationSeconds: session.durationSeconds || session.durationSec || 0,
      sessionType: session.sessionType ?? 'focus',
      status: session.status,
      sceneId: session.sceneId,
      roomId: session.roomId,
      taskTitle: session.taskId ? taskTitles.get(session.taskId) ?? null : null,
    }))
}
