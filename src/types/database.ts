/**
 * IndexedDB 业务实体类型。
 * 每个接口与 services/database/schema.ts 中的一张表一一对应。
 */

export type SessionStatus = 'active' | 'completed' | 'abandoned' | 'interrupted'
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

/** 一次专注 / 休息记录 */
export interface StudySessionRecord {
  id: string
  guestId: string
  roomId: string | null
  sceneId: string | null
  taskId: string | null
  startedAt: number
  endedAt: number | null
  /** v1 遗留字段，新记录与 durationSeconds 写入相同值 */
  durationSec: number
  durationSeconds: number
  sessionType: 'focus' | 'break'
  status: SessionStatus
  note: string
  createdAt: number
  updatedAt: number
}

/** 学习任务 */
export interface StudyTaskRecord {
  id: string
  guestId: string
  title: string
  description: string
  /** v1 字段 note 兼容保留 */
  note: string
  priority: TaskPriority
  status: TaskStatus
  estimatedMinutes: number
  sceneId: string | null
  dueAt: number | null
  completedAt: number | null
  createdAt: number
  updatedAt: number
}

/** 场景收藏 */
export interface SceneFavoriteRecord {
  /** 复合主键：`${guestId}::${sceneId}` */
  id: string
  guestId: string
  sceneId: string
  createdAt: number
}

/** 用户偏好；每个游客仅一条记录，主键即 guestId */
export interface UserPreferencesRecord {
  id: string
  guestId: string
  theme: 'light' | 'dark' | 'system'
  locale: 'zh-CN' | 'en-US'
  ambienceEnabled: boolean
  soundVolume: number
  reduceMotion: boolean
  ambienceId: string | null
  ambienceVolume: number
  musicId: string | null
  musicVolume: number
  dailyGoalMinutes: number
  createdAt: number
  updatedAt: number
}

/** 自习室配置 */
export interface RoomConfigRecord {
  id: string
  guestId: string
  name: string
  sceneId: string | null
  ambienceId: string | null
  musicId: string | null
  companionIds: string[]
  perspective: 'first' | 'third'
  mediaMode: 'image' | 'video'
  /** 场景视频是否出声；旧记录缺失时按开启处理。 */
  soundEnabled: boolean
  focusMinutes: number
  breakMinutes: number
  isPrivate: boolean
  createdAt: number
  updatedAt: number
}

/** 游客的人物配置，完整字段定义在 companion.ts */
export type { CompanionConfig as UserCompanionRecord } from './companion'
