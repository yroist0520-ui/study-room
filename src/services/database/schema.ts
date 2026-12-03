/** 数据库名称与版本。每次变更表结构都必须递增 DB_VERSION。 */
export const DB_NAME = 'study-room-db'
export const DB_VERSION = 6

/** v1 / v2 的原始表结构，用于从旧版本平滑升级。 */
export const LEGACY_STORE_SPECS = {
  studySessions: 'id, guestId, sceneId, startedAt, status, [guestId+startedAt]',
  studyTasks: 'id, guestId, status, createdAt, [guestId+status]',
  sceneFavorites: 'id, guestId, sceneId, &[guestId+sceneId], createdAt',
  userPreferences: 'id, guestId, updatedAt',
  roomConfigs: 'id, guestId, sceneId, updatedAt',
  userCompanions: 'id, guestId, companionId, &[guestId+companionId]',
} as const

/** v3：学习工具表结构。 */
export const V3_STORE_SPECS = {
  studySessions: 'id, guestId, sceneId, taskId, startedAt, status, [guestId+startedAt]',
  studyTasks: 'id, guestId, status, dueAt, createdAt, [guestId+status]',
  sceneFavorites: 'id, guestId, sceneId, &[guestId+sceneId], createdAt',
  userPreferences: 'id, guestId, updatedAt',
  roomConfigs: 'id, guestId, sceneId, updatedAt',
  userCompanions: 'id, guestId, companionId, &[guestId+companionId]',
  timerSettings: 'id, guestId, updatedAt',
  timerStates: 'id, guestId, status, updatedAt',
} as const

/**
 * v4：新增公共人物目录 companions；userCompanions 改为按房间隔离的复合唯一索引。
 * &[guestId+companionId+roomId] 确保同一游客在同一房间不会重复添加同一人物。
 */
export const V4_STORE_SPECS = {
  ...V3_STORE_SPECS,
  companions: 'id, style, isPublished, sortOrder',
  userCompanions: 'id, guestId, companionId, roomId, &[guestId+companionId+roomId], updatedAt',
} as const

/**
 * v5：新增监督官相关表。
 * guardSettings 每个游客一条（主键即 guestId）；guardEvents 仅记录事件类型与时间戳，
 * 不存储键盘输入、访问网址或摄像头数据。
 */
export const V5_STORE_SPECS = {
  ...V4_STORE_SPECS,
  guardSettings: 'id, guestId, updatedAt',
  guardEvents: 'id, guestId, roomId, eventType, occurredAt, [guestId+occurredAt]',
} as const

/**
 * v6：新增账号与同步相关表。
 * - syncQueue：待同步任务队列，按 userId 隔离，支持失败重试。
 * - accountLinks：游客 UUID 与正式账号的关联记录，保证同一游客只关联一次，
 *   重复登录不会重复迁移。
 * - syncState：每个账号每张表的最后同步时间戳，用于增量拉取与冲突判定。
 * - syncConflicts：无法安全合并时保留的冲突副本，双方内容都不丢弃。
 */
export const STORE_SPECS = {
  ...V5_STORE_SPECS,
  syncQueue: 'id, userId, tableName, recordId, status, [userId+status], [userId+createdAt]',
  accountLinks: 'id, guestId, userId, linkedAt, [guestId+userId]',
  syncState: 'id, userId, tableName, [userId+tableName]',
  syncConflicts: 'id, userId, tableName, recordId, resolved, [userId+resolved]',
} as const
