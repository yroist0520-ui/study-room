import type {
  CompanionConfig,
  GuardSettings,
  RoomConfigRecord,
  SceneFavoriteRecord,
  StudySessionRecord,
  StudyTaskRecord,
  SyncTable,
  UserPreferencesRecord,
} from '@/types'
import {
  computeCloudId,
  computeCloudIdFromLocalId,
  toCloudCompanion,
  toCloudFavorite,
  toCloudGuardSettings,
  toCloudPreferences,
  toCloudRoom,
  toCloudSession,
  toCloudTask,
  type CloudRow,
} from './mappers'

/**
 * 把本地记录转换成可直接上传云端的行。
 *
 * 队列里保存的必须是「云端行」而不是本地记录：
 * 上传时直接使用队列内容，不再做第二次转换，
 * 这样重试与幂等重放都使用完全相同的数据形状。
 */
export function toCloudRowFor(
  table: SyncTable,
  userId: string,
  record: unknown,
): CloudRow {
  switch (table) {
    case 'study_sessions':
      return toCloudSession(userId, record as StudySessionRecord)
    case 'study_tasks':
      return toCloudTask(userId, record as StudyTaskRecord)
    case 'scene_favorites':
      return toCloudFavorite(userId, record as SceneFavoriteRecord)
    case 'room_configs':
      return toCloudRoom(userId, record as RoomConfigRecord)
    case 'user_companions':
      return toCloudCompanion(userId, record as CompanionConfig)
    case 'guard_settings':
      return toCloudGuardSettings(userId, record as GuardSettings)
    case 'user_preferences':
      return toCloudPreferences(userId, record as UserPreferencesRecord)
    default:
      throw new Error(`未知的同步表：${table}`)
  }
}

export { computeCloudId, computeCloudIdFromLocalId }
