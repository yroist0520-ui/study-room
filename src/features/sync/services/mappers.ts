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
import { cloudRecordId } from '../utils/uuidv5'
import { DEFAULT_DAILY_GOAL_MINUTES } from '@/config/preferences'

/**
 * 本地 IndexedDB 记录与云端 Postgres 行的双向映射。
 *
 * 关键约定：
 * - 云端 id 由「账号 + 表名 + 稳定业务键」派生，任何设备上传同一条记录都得到同一个 id，
 *   这是幂等同步的基础。
 * - 稳定业务键不能包含设备本地标识（如 scopeId），否则换设备就会生成新 id，
 *   造成重复数据。因此收藏用 sceneId，单例表用固定的 'singleton'。
 * - local_id 保存客户端原始主键，回写本地时用它定位记录。
 * - client_updated_at / client_created_at 直接使用本地的 epoch 毫秒时间戳，
 *   冲突判定时两端用的是同一把尺子，不受时区影响。
 */

/** 云端行的通用形状。 */
export type CloudRow = Record<string, unknown>

/**
 * 每张表的稳定业务键提取器。
 *
 * 这些键必须在所有设备上保持一致：
 * - 大多数表的本地 id 是 UUID，天然跨设备一致。
 * - 收藏的本地 id 含 scopeId，改用 sceneId。
 * - 单例表（监督官设置、用户偏好）本地 id 是 scopeId，改用固定的 'singleton'，
 *   配合数据库的 user_id 唯一约束，保证每个账号只有一行。
 */
const CLOUD_KEY: Record<SyncTable, (record: never) => string> = {
  study_sessions: (record: StudySessionRecord) => record.id,
  study_tasks: (record: StudyTaskRecord) => record.id,
  scene_favorites: (record: SceneFavoriteRecord) => record.sceneId,
  room_configs: (record: RoomConfigRecord) => record.id,
  user_companions: (record: CompanionConfig) => record.id,
  guard_settings: () => 'singleton',
  user_preferences: () => 'singleton',
}

/** epoch 毫秒转 ISO 字符串（timestamptz 友好的形式）。 */
export function toIsoTime(timestamp: number | null | undefined): string | null {
  if (timestamp === null || timestamp === undefined || !Number.isFinite(timestamp)) return null
  return new Date(timestamp).toISOString()
}

/** ISO 字符串转 epoch 毫秒。 */
export function fromIsoTime(value: string | null | undefined): number | null {
  if (!value) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** 计算一条本地记录对应的云端主键。 */
export function computeCloudId(userId: string, table: SyncTable, record: object): string {
  const key = (CLOUD_KEY[table] as (r: never) => string)(record as never)
  return cloudRecordId(userId, table, key)
}

/** 计算一条本地记录对应的稳定业务键。 */
export function computeCloudKey(table: SyncTable, record: object): string {
  return (CLOUD_KEY[table] as (r: never) => string)(record as never)
}

/**
 * 仅凭本地主键推导云端主键。
 * 删除操作时本地记录已经不存在，只能用主键反推。
 */
export function computeCloudIdFromLocalId(
  userId: string,
  table: SyncTable,
  localId: string,
): string {
  let key: string
  switch (table) {
    case 'scene_favorites':
      // 本地收藏主键是 `${scopeId}::${sceneId}`，稳定键是 sceneId。
      key = localId.includes('::') ? localId.slice(localId.lastIndexOf('::') + 2) : localId
      break
    case 'guard_settings':
    case 'user_preferences':
      key = 'singleton'
      break
    default:
      key = localId
  }
  return cloudRecordId(userId, table, key)
}

// ---------------------------------------------------------------- 上行映射

export function toCloudSession(userId: string, record: StudySessionRecord): CloudRow {
  const focusSeconds = record.sessionType === 'focus' ? record.durationSeconds : 0
  const breakSeconds = record.sessionType === 'break' ? record.durationSeconds : 0
  return {
    id: computeCloudId(userId, 'study_sessions', record),
    local_id: record.id,
    user_id: userId,
    room_id: record.roomId,
    scene_id: record.sceneId,
    task_id: record.taskId,
    started_at: toIsoTime(record.startedAt),
    ended_at: toIsoTime(record.endedAt),
    duration_seconds: record.durationSeconds,
    focus_seconds: focusSeconds,
    break_seconds: breakSeconds,
    session_type: record.sessionType,
    status: record.status,
    note: record.note,
    client_created_at: record.createdAt,
    client_updated_at: record.updatedAt,
  }
}

export function toCloudTask(userId: string, record: StudyTaskRecord): CloudRow {
  return {
    id: computeCloudId(userId, 'study_tasks', record),
    local_id: record.id,
    user_id: userId,
    title: record.title,
    description: record.description,
    note: record.note,
    priority: record.priority,
    status: record.status,
    estimated_minutes: record.estimatedMinutes,
    scene_id: record.sceneId,
    due_at: toIsoTime(record.dueAt),
    completed_at: toIsoTime(record.completedAt),
    completed: record.status === 'completed',
    client_created_at: record.createdAt,
    client_updated_at: record.updatedAt,
  }
}

export function toCloudFavorite(userId: string, record: SceneFavoriteRecord): CloudRow {
  return {
    id: computeCloudId(userId, 'scene_favorites', record),
    user_id: userId,
    scene_id: record.sceneId,
    client_created_at: record.createdAt,
    client_updated_at: record.createdAt,
  }
}

export function toCloudRoom(userId: string, record: RoomConfigRecord): CloudRow {
  return {
    id: computeCloudId(userId, 'room_configs', record),
    local_id: record.id,
    user_id: userId,
    name: record.name,
    scene_id: record.sceneId,
    ambience_id: record.ambienceId,
    music_id: record.musicId,
    perspective: record.perspective,
    media_mode: record.mediaMode,
    sound_enabled: record.soundEnabled !== false,
    // 人物列表属于弹性配置，用 JSONB 承载是合适的。
    companion_config: JSON.stringify(record.companionIds ?? []),
    focus_minutes: record.focusMinutes,
    break_minutes: record.breakMinutes,
    is_private: record.isPrivate,
    client_created_at: record.createdAt,
    client_updated_at: record.updatedAt,
  }
}

export function toCloudCompanion(userId: string, record: CompanionConfig): CloudRow {
  return {
    id: computeCloudId(userId, 'user_companions', record),
    local_id: record.id,
    user_id: userId,
    companion_id: record.companionId,
    room_id: record.roomId,
    // 摆放参数属于灵活配置，整块放进 JSONB。
    configuration: JSON.stringify({
      positionX: record.positionX,
      positionY: record.positionY,
      scale: record.scale,
      isVisible: record.isVisible,
      isLocked: record.isLocked,
      showInFirstPerson: record.showInFirstPerson,
      personality: record.personality,
      interactionLevel: record.interactionLevel,
      zIndex: record.zIndex,
    }),
    client_created_at: record.createdAt,
    client_updated_at: record.updatedAt,
  }
}

export function toCloudGuardSettings(userId: string, record: GuardSettings): CloudRow {
  return {
    id: computeCloudId(userId, 'guard_settings', record),
    user_id: userId,
    settings: JSON.stringify({
      enabled: record.enabled,
      level: record.level,
      visibilityAlert: record.visibilityAlert,
      idleAlert: record.idleAlert,
      focusCompleteAlert: record.focusCompleteAlert,
      breakCompleteAlert: record.breakCompleteAlert,
      reminderInterval: record.reminderInterval,
      cameraPreference: record.cameraPreference,
    }),
    client_updated_at: record.updatedAt,
  }
}

export function toCloudPreferences(userId: string, record: UserPreferencesRecord): CloudRow {
  return {
    id: computeCloudId(userId, 'user_preferences', record),
    user_id: userId,
    preferences: JSON.stringify({
      theme: record.theme,
      locale: record.locale,
      ambienceEnabled: record.ambienceEnabled,
      soundVolume: record.soundVolume,
      reduceMotion: record.reduceMotion,
      ambienceId: record.ambienceId,
      ambienceVolume: record.ambienceVolume,
      musicId: record.musicId,
      musicVolume: record.musicVolume,
      dailyGoalMinutes: record.dailyGoalMinutes,
    }),
    client_updated_at: record.updatedAt,
  }
}

// ---------------------------------------------------------------- 下行映射

/**
 * 从云端行还原本地会话记录。
 *
 * @param scopeId 本地数据作用域：写入的记录只属于当前账号（或游客）的分区。
 */
export function fromCloudSession(row: CloudRow, scopeId: string): StudySessionRecord {
  const durationSeconds = Number(row.duration_seconds ?? 0)
  return {
    id: String(row.local_id ?? row.id),
    guestId: scopeId,
    roomId: (row.room_id as string | null) ?? null,
    sceneId: (row.scene_id as string | null) ?? null,
    taskId: (row.task_id as string | null) ?? null,
    startedAt: fromIsoTime(row.started_at as string) ?? 0,
    endedAt: fromIsoTime(row.ended_at as string),
    durationSec: durationSeconds,
    durationSeconds,
    sessionType: (row.session_type as 'focus' | 'break') ?? 'focus',
    status: (row.status as StudySessionRecord['status']) ?? 'completed',
    note: (row.note as string) ?? '',
    createdAt: Number(row.client_created_at ?? 0),
    updatedAt: Number(row.client_updated_at ?? 0),
  }
}

/** 从云端行还原本地任务。 */
export function fromCloudTask(row: CloudRow, scopeId: string): StudyTaskRecord {
  const status = (row.status as StudyTaskRecord['status']) ?? 'todo'
  return {
    id: String(row.local_id ?? row.id),
    guestId: scopeId,
    title: (row.title as string) ?? '',
    description: (row.description as string) ?? '',
    note: (row.note as string) ?? '',
    priority: (row.priority as StudyTaskRecord['priority']) ?? 'medium',
    status,
    estimatedMinutes: Number(row.estimated_minutes ?? 25),
    sceneId: (row.scene_id as string | null) ?? null,
    dueAt: fromIsoTime(row.due_at as string),
    completedAt: fromIsoTime(row.completed_at as string),
    createdAt: Number(row.client_created_at ?? 0),
    updatedAt: Number(row.client_updated_at ?? 0),
  }
}

/** 从云端行还原本地收藏。 */
export function fromCloudFavorite(row: CloudRow, scopeId: string): SceneFavoriteRecord {
  const sceneId = String(row.scene_id ?? '')
  const createdAt = Number(row.client_created_at ?? 0)
  return {
    // 本地收藏主键包含本机作用域，与其他表保持一致。
    id: `${scopeId}::${sceneId}`,
    guestId: scopeId,
    sceneId,
    createdAt,
  }
}

/** 从云端行还原本地房间配置。 */
export function fromCloudRoom(row: CloudRow, scopeId: string): RoomConfigRecord {
  let companionIds: string[] = []
  try {
    const parsed = JSON.parse(String(row.companion_config ?? '[]'))
    if (Array.isArray(parsed)) companionIds = parsed.filter((v): v is string => typeof v === 'string')
  } catch {
    companionIds = []
  }
  return {
    id: String(row.local_id ?? row.id),
    guestId: scopeId,
    name: (row.name as string) ?? 'Private Room',
    sceneId: (row.scene_id as string | null) ?? null,
    ambienceId: (row.ambience_id as string | null) ?? null,
    musicId: (row.music_id as string | null) ?? null,
    companionIds,
    perspective: (row.perspective as RoomConfigRecord['perspective']) ?? 'first',
    mediaMode: (row.media_mode as RoomConfigRecord['mediaMode']) ?? 'image',
    soundEnabled: row.sound_enabled !== false,
    focusMinutes: Number(row.focus_minutes ?? 25),
    breakMinutes: Number(row.break_minutes ?? 5),
    isPrivate: row.is_private !== false,
    createdAt: Number(row.client_created_at ?? 0),
    updatedAt: Number(row.client_updated_at ?? 0),
  }
}

/** 从云端行还原本地人物配置。 */
export function fromCloudCompanion(row: CloudRow, scopeId: string): CompanionConfig {
  let configuration: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(String(row.configuration ?? '{}'))
    if (parsed && typeof parsed === 'object') configuration = parsed
  } catch {
    configuration = {}
  }
  return {
    id: String(row.local_id ?? row.id),
    guestId: scopeId,
    companionId: String(row.companion_id ?? ''),
    roomId: (row.room_id as string | null) ?? null,
    positionX: Number(configuration.positionX ?? 0.78),
    positionY: Number(configuration.positionY ?? 0.72),
    scale: Number(configuration.scale ?? 1),
    isVisible: configuration.isVisible !== false,
    isLocked: configuration.isLocked === true,
    showInFirstPerson: configuration.showInFirstPerson === true,
    personality: Array.isArray(configuration.personality) ? configuration.personality : [],
    interactionLevel: (configuration.interactionLevel as CompanionConfig['interactionLevel']) ?? 'quiet',
    zIndex: Number(configuration.zIndex ?? 1),
    createdAt: Number(row.client_created_at ?? 0),
    updatedAt: Number(row.client_updated_at ?? 0),
  }
}

/** 从云端行还原本地监督设置。 */
export function fromCloudGuardSettings(row: CloudRow, scopeId: string): GuardSettings {
  let settings: Partial<GuardSettings> = {}
  try {
    const parsed = JSON.parse(String(row.settings ?? '{}'))
    if (parsed && typeof parsed === 'object') settings = parsed
  } catch {
    settings = {}
  }
  return {
    id: scopeId,
    guestId: scopeId,
    enabled: settings.enabled === true,
    level: (settings.level as GuardSettings['level']) ?? 'quiet',
    visibilityAlert: settings.visibilityAlert !== false,
    idleAlert: settings.idleAlert !== false,
    focusCompleteAlert: settings.focusCompleteAlert !== false,
    breakCompleteAlert: settings.breakCompleteAlert !== false,
    reminderInterval: Number(settings.reminderInterval ?? 20),
    cameraPreference: settings.cameraPreference === true,
    updatedAt: Number(row.client_updated_at ?? 0),
  }
}

/** 从云端行还原本地用户偏好。 */
export function fromCloudPreferences(row: CloudRow, scopeId: string): UserPreferencesRecord {
  let prefs: Partial<UserPreferencesRecord> = {}
  try {
    const parsed = JSON.parse(String(row.preferences ?? '{}'))
    if (parsed && typeof parsed === 'object') prefs = parsed
  } catch {
    prefs = {}
  }
  const now = Number(row.client_updated_at ?? 0)
  return {
    id: scopeId,
    guestId: scopeId,
    theme: (prefs.theme as UserPreferencesRecord['theme']) ?? 'light',
    locale: (prefs.locale as UserPreferencesRecord['locale']) ?? 'zh-CN',
    ambienceEnabled: prefs.ambienceEnabled !== false,
    soundVolume: Number(prefs.soundVolume ?? 0.6),
    reduceMotion: prefs.reduceMotion === true,
    ambienceId: (prefs.ambienceId as string | null) ?? null,
    ambienceVolume: Number(prefs.ambienceVolume ?? 0.5),
    musicId: (prefs.musicId as string | null) ?? null,
    musicVolume: Number(prefs.musicVolume ?? 0.45),
    dailyGoalMinutes: Number(prefs.dailyGoalMinutes ?? DEFAULT_DAILY_GOAL_MINUTES),
    createdAt: now,
    updatedAt: now,
  }
}
