import { db, openDatabase } from '@/services/database'
import type { StudySessionRecord, TimerSettings, TimerSnapshot } from '@/types'
import { elapsedSeconds } from './timerEngine'
import { trackLocalChange } from '@/features/sync/services/syncTracker'

/** 计时偏好与运行快照的 IndexedDB 持久化服务。所有记录以 scopeId 隔离。 */

export function buildDefaultSettings(scopeId: string): TimerSettings {
  return {
    id: scopeId,
    guestId: scopeId,
    modeId: 'preset-25-5',
    focusMinutes: 25,
    breakMinutes: 5,
    autoStartBreak: false,
    soundEnabled: true,
    selectedTaskId: null,
    updatedAt: Date.now(),
  }
}

function normalizeSettings(record: TimerSettings | undefined, scopeId: string): TimerSettings {
  const defaults = buildDefaultSettings(scopeId)
  if (!record) return defaults
  return { ...defaults, ...record }
}

export async function getTimerSettings(scopeId: string): Promise<TimerSettings> {
  await openDatabase()
  const record = await db.timerSettings.get(scopeId)
  const settings = normalizeSettings(record, scopeId)
  if (!record) await db.timerSettings.put(settings)
  return settings
}

export async function saveTimerSettings(settings: TimerSettings): Promise<void> {
  await openDatabase()
  await db.timerSettings.put({ ...settings, updatedAt: Date.now() })
}

export async function getTimerSnapshot(scopeId: string): Promise<TimerSnapshot | null> {
  await openDatabase()
  return (await db.timerStates.get(scopeId)) ?? null
}

export async function saveTimerSnapshot(snapshot: TimerSnapshot): Promise<void> {
  await openDatabase()
  await db.timerStates.put({ ...snapshot, updatedAt: Date.now() })
}

export async function clearTimerSnapshot(scopeId: string): Promise<void> {
  await openDatabase()
  await db.timerStates.delete(scopeId)
}

/**
 * 幂等保存学习记录：sessionId 同时作为记录主键。
 * 同一轮完成无论被调用多少次，都只会写入一条记录。
 */
export async function saveSessionRecord(scopeId: string, snapshot: TimerSnapshot): Promise<StudySessionRecord> {
  await openDatabase()
  // syncQueue 也纳入事务范围：本地记录与同步任务要么都成功，要么都不生效。
  return db.transaction('rw', db.studySessions, db.syncQueue, async () => {
    const existing = await db.studySessions.get(snapshot.sessionId)
    if (existing) return existing

    const now = Date.now()
    const seconds = Math.max(0, Math.round(elapsedSeconds(snapshot, now)))
    const status: StudySessionRecord['status'] =
      snapshot.status === 'completed' ? 'completed' : snapshot.status === 'interrupted' ? 'interrupted' : 'abandoned'

    const record: StudySessionRecord = {
      id: snapshot.sessionId,
      guestId: scopeId,
      roomId: snapshot.roomId,
      sceneId: snapshot.sceneId,
      taskId: snapshot.taskId,
      startedAt: snapshot.startedAt ?? snapshot.pausedAt ?? now,
      endedAt: now,
      durationSec: seconds,
      durationSeconds: seconds,
      sessionType: snapshot.sessionType,
      status,
      note: '',
      createdAt: now,
      updatedAt: now,
    }
    await db.studySessions.put(record)
    await trackLocalChange('study_sessions', record.id, record)
    return record
  })
}
