/**
 * 同步与账号相关的类型定义。
 *
 * 放在 src/types 下与项目既有约定一致；
 * features/sync/types 只做再导出，避免两处定义漂移。
 */

/** 同步状态机。 */
export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error' | 'offline'

/** 可同步的业务表，与本地 Dexie 表一一对应。 */
export type SyncTable =
  | 'study_sessions'
  | 'study_tasks'
  | 'scene_favorites'
  | 'room_configs'
  | 'user_companions'
  | 'guard_settings'
  | 'user_preferences'

/** 队列操作类型。 */
export type SyncOperation = 'upsert' | 'delete'

/** 单条待同步任务。 */
export interface SyncQueueItem {
  /** 队列项主键 */
  id: string
  /** 归属账号；不同账号的任务不会互相执行 */
  userId: string
  /** 目标业务表 */
  tableName: SyncTable
  /** 目标记录在本地 Dexie 中的主键 */
  recordId: string
  operation: SyncOperation
  /** 操作快照，用于重放与幂等 */
  payload: string
  /**
   * 队列任务状态。
   * - pending：待执行（可能处于退避等待中）。
   * - processing：执行中。
   * - failed：重试次数耗尽，等待用户手动重试。
   * - suspended：因切换账号被挂起，不参与执行；原账号重新登录时恢复为 pending。
   */
  status: 'pending' | 'processing' | 'failed' | 'suspended'
  retryCount: number
  createdAt: number
  updatedAt: number
  /** 下次可重试时间戳，用于退避 */
  nextAttemptAt: number
  lastError: string | null
}

/** 冲突处理策略。 */
export type ConflictStrategy = 'newest-wins' | 'merge-set' | 'keep-local' | 'keep-remote'

/** 单条记录的冲突判定结果。 */
export interface ConflictResolution<T> {
  winner: T
  strategy: ConflictStrategy
  /** 是否发生了真实冲突（两边都有且内容不同） */
  conflicted: boolean
}

/** 迁移摘要：登录后把游客数据搬到云端的统计结果。 */
export interface MigrationSummary {
  /** 本次涉及的总记录数 */
  total: number
  /** 成功写入云端的记录数 */
  migrated: number
  /** 云端已存在、按稳定 ID 跳过的记录数 */
  skipped: number
  /** 失败的记录数 */
  failed: number
  /** 迁移完成后仍未同步的记录数 */
  pending: number
  /** 逐表明细 */
  details: MigrationTableDetail[]
  /** 迁移过程中的错误信息 */
  errors: string[]
}

export interface MigrationTableDetail {
  tableName: SyncTable
  total: number
  migrated: number
  skipped: number
  failed: number
}

/** 云端连接状态。 */
export type CloudConnectionStatus = 'unconfigured' | 'checking' | 'connected' | 'error'

/**
 * 游客身份与正式账号的关联记录。
 * 同一游客 UUID 关联到同一账号时不会重复迁移。
 */
export interface AccountLink {
  /** 主键：`${guestId}::${userId}` */
  id: string
  guestId: string
  userId: string
  linkedAt: number
}

/** 每个账号每张表的同步状态。 */
export interface SyncState {
  /** 主键：`${userId}::${tableName}` */
  id: string
  userId: string
  tableName: SyncTable
  /** 最后一次成功同步的时间戳 */
  lastSyncedAt: number
  /** 最后一次成功同步时看到的最大 client_updated_at，用于增量拉取 */
  lastSyncedCursor: number
}

/**
 * 冲突副本。
 *
 * 当同一条记录在两台设备上被改到无法安全合并时，
 * 保留双方内容并提示用户，绝不静默丢弃任何一方的数据。
 */
export interface SyncConflict {
  /** 主键：`${userId}::${tableName}::${recordId}` */
  id: string
  userId: string
  tableName: SyncTable
  /** 业务键 */
  recordId: string
  /** 本地版本快照 */
  localPayload: string | null
  /** 云端版本快照 */
  remotePayload: string | null
  /** 本地版本时间戳 */
  localUpdatedAt: number | null
  /** 云端版本时间戳 */
  remoteUpdatedAt: number | null
  detectedAt: number
  resolved: boolean
}
