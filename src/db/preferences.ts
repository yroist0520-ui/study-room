import { db, openDatabase } from '@/services/database'
import type { UserPreferencesRecord } from '@/types'
import { trackLocalChange } from '@/features/sync/services/syncTracker'
import {
  DEFAULT_AMBIENCE_VOLUME,
  DEFAULT_DAILY_GOAL_MINUTES,
  DEFAULT_MUSIC_VOLUME,
  DEFAULT_SOUND_VOLUME,
} from '@/config/preferences'

/** 首次访问时写入一条默认偏好；这是真实业务数据，存放在 IndexedDB。 */
export function buildDefaultPreferences(scopeId: string): UserPreferencesRecord {
  const now = Date.now()
  return {
    id: scopeId,
    guestId: scopeId,
    theme: 'light',
    locale: 'zh-CN',
    ambienceEnabled: true,
    soundVolume: DEFAULT_SOUND_VOLUME,
    reduceMotion: false,
    ambienceId: null,
    ambienceVolume: DEFAULT_AMBIENCE_VOLUME,
    musicId: null,
    musicVolume: DEFAULT_MUSIC_VOLUME,
    dailyGoalMinutes: DEFAULT_DAILY_GOAL_MINUTES,
    createdAt: now,
    updatedAt: now,
  }
}

/** 旧版本偏好记录缺少的新字段在这里补齐，不覆盖用户已有选择。 */
function normalizePreferences(record: UserPreferencesRecord): UserPreferencesRecord {
  return {
    ...record,
    ambienceId: record.ambienceId ?? null,
    ambienceVolume: record.ambienceVolume ?? DEFAULT_AMBIENCE_VOLUME,
    musicId: record.musicId ?? null,
    musicVolume: record.musicVolume ?? DEFAULT_MUSIC_VOLUME,
    dailyGoalMinutes: record.dailyGoalMinutes ?? DEFAULT_DAILY_GOAL_MINUTES,
  }
}

/** 读取偏好；不存在时按默认值创建并持久化。 */
export async function getPreferences(scopeId: string): Promise<UserPreferencesRecord> {
  await openDatabase()
  const existing = await db.userPreferences.get(scopeId)
  if (existing) return normalizePreferences(existing)
  const defaults = buildDefaultPreferences(scopeId)
  await db.userPreferences.put(defaults)
  return defaults
}

/** 局部更新偏好，始终刷新 updatedAt。 */
export async function updatePreferences(
  scopeId: string,
  patch: Partial<
    Pick<
      UserPreferencesRecord,
      | 'theme'
      | 'locale'
      | 'ambienceEnabled'
      | 'soundVolume'
      | 'reduceMotion'
      | 'ambienceId'
      | 'ambienceVolume'
      | 'musicId'
      | 'musicVolume'
      | 'dailyGoalMinutes'
    >
  >,
): Promise<UserPreferencesRecord> {
  const current = await getPreferences(scopeId)
  const next: UserPreferencesRecord = { ...current, ...patch, updatedAt: Date.now() }
  await db.userPreferences.put(next)
  await trackLocalChange('user_preferences', next.id, next)
  return next
}
