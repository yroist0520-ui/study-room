import { db, openDatabase } from '@/services/database'
import type { AccountLink, SyncQueueItem, SyncState, SyncTable } from '@/features/sync/types'
import { createUuid } from '@/utils/uuid'

/**
 * 同步队列与账号关联的数据访问层。
 *
 * 设计要点：
 * - 队列项带 userId，切换账号时不会把上一个账号的任务带到下一个账号执行。
 * - 队列项主键由「账号 + 表 + 记录 + 操作」派生，因此同一记录重复入队只会覆盖，
 *   天然幂等，不会堆积重复任务。
 * - 失败重试用指数退避，避免短时间无限请求云端。
 */

/** 重试退避基数（毫秒）：第 n 次失败等待 BASE * 2^(n-1)。 */
const RETRY_BASE_MS = 5_000
/** 最大退避上限 5 分钟。 */
const RETRY_MAX_MS = 300_000
/** 超过该重试次数后标记为 failed，等待用户手动重试。 */
export const MAX_RETRY_COUNT = 8

/** 生成队列项主键：同一账号同一记录的同一操作只有一个队列项。 */
function queueItemId(userId: string, tableName: SyncTable, recordId: string, operation: string): string {
  return `${userId}::${tableName}::${recordId}::${operation}`
}

/**
 * 入队一条同步任务。
 * 同键的旧任务会被覆盖，因此「先本地保存、再入队」的流程可以安全重复调用。
 */
export async function enqueueSyncTask(params: {
  userId: string
  tableName: SyncTable
  recordId: string
  operation: 'upsert' | 'delete'
  payload: unknown
}): Promise<SyncQueueItem> {
  await openDatabase()
  const now = Date.now()
  const id = queueItemId(params.userId, params.tableName, params.recordId, params.operation)
  const existing = await db.syncQueue.get(id)

  const item: SyncQueueItem = {
    id,
    userId: params.userId,
    tableName: params.tableName,
    recordId: params.recordId,
    operation: params.operation,
    payload: JSON.stringify(params.payload ?? null),
    status: 'pending',
    // 已经在失败重试中的任务，重新入队时保留重试次数，避免无限重试被绕过。
    retryCount: existing?.retryCount ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    nextAttemptAt: now,
    lastError: null,
  }

  await db.syncQueue.put(item)
  return item
}

/** 读取某个账号当前待处理的任务，按创建时间排序。 */
export async function getPendingSyncTasks(userId: string): Promise<SyncQueueItem[]> {
  await openDatabase()
  const items = await db.syncQueue.where('userId').equals(userId).toArray()
  const now = Date.now()
  return items
    // 挂起状态表示「当前账号不执行」，绝不能进入待执行列表。
    .filter((item) => item.status !== 'suspended')
    .filter((item) => item.status !== 'failed' || item.nextAttemptAt <= now)
    .filter((item) => item.status !== 'processing' || item.nextAttemptAt <= now)
    .sort((a, b) => a.createdAt - b.createdAt)
}

/** 读取某个账号的全部队列任务（含失败项），用于统计。 */
export async function getAllSyncTasks(userId: string): Promise<SyncQueueItem[]> {
  await openDatabase()
  const items = await db.syncQueue.where('userId').equals(userId).toArray()
  return items.sort((a, b) => a.createdAt - b.createdAt)
}

/** 统计某个账号的待同步数与失败数。 */
export async function getSyncCounts(userId: string): Promise<{ pending: number; failed: number }> {
  await openDatabase()
  const items = await db.syncQueue.where('userId').equals(userId).toArray()
  return {
    pending: items.filter((item) => item.status === 'pending' || item.status === 'processing').length,
    failed: items.filter((item) => item.status === 'failed').length,
  }
}

/** 标记任务成功。成功任务直接移除，避免队列无限增长。 */
export async function completeSyncTask(id: string): Promise<void> {
  await openDatabase()
  await db.syncQueue.delete(id)
}

/** 标记任务失败并安排退避重试。 */
export async function failSyncTask(id: string, error: string): Promise<void> {
  await openDatabase()
  const item = await db.syncQueue.get(id)
  if (!item) return

  const retryCount = item.retryCount + 1
  const delay = Math.min(RETRY_BASE_MS * 2 ** (retryCount - 1), RETRY_MAX_MS)
  const now = Date.now()

  await db.syncQueue.put({
    ...item,
    status: retryCount >= MAX_RETRY_COUNT ? 'failed' : 'pending',
    retryCount,
    updatedAt: now,
    nextAttemptAt: now + delay,
    lastError: error.slice(0, 500),
  })
}

/** 清空某个账号的失败任务，让用户可以手动重试。 */
export async function resetFailedSyncTasks(userId: string): Promise<number> {
  await openDatabase()
  const items = await db.syncQueue.where('userId').equals(userId).toArray()
  const failed = items.filter((item) => item.status === 'failed')
  const now = Date.now()
  await db.syncQueue.bulkPut(
    failed.map((item) => ({
      ...item,
      status: 'pending' as const,
      updatedAt: now,
      nextAttemptAt: now,
    })),
  )
  return failed.length
}

/**
 * 切换账号时调用：把其他账号的队列任务标记为不可执行。
 * 未完成的数据仍保留在本地（不删除），只是不会在新账号下被错误上传。
 *
 * 实现要点：
 * - 使用独立的 `suspended` 状态，而不是把状态改回 `pending`。
 *   改回 pending 会清掉失败次数与退避时间，等于替别的账号「免费重试」，
 *   也会让别人的失败任务立刻重新排队，违背退避设计。
 * - 只改状态，不改 retryCount / nextAttemptAt / lastError，
 *   对方重新登录时仍能接着上次的进度重试。
 */
export async function suspendOtherAccounts(currentUserId: string): Promise<number> {
  await openDatabase()
  const items = await db.syncQueue.toArray()
  const others = items.filter(
    (item) => item.userId !== currentUserId && item.status !== 'suspended',
  )
  const now = Date.now()
  await db.syncQueue.bulkPut(
    others.map((item) => ({
      ...item,
      status: 'suspended' as const,
      updatedAt: now,
    })),
  )
  return others.length
}

/**
 * 账号重新登录时调用：恢复该账号此前被挂起的任务。
 * 挂起只是「当前不可执行」，不是失败，因此直接回到 pending 并立即可执行。
 */
export async function resumeAccountTasks(userId: string): Promise<number> {
  await openDatabase()
  const items = await db.syncQueue.where('userId').equals(userId).toArray()
  const suspended = items.filter((item) => item.status === 'suspended')
  const now = Date.now()
  await db.syncQueue.bulkPut(
    suspended.map((item) => ({
      ...item,
      status: 'pending' as const,
      updatedAt: now,
      nextAttemptAt: now,
    })),
  )
  return suspended.length
}

// ---------------------------------------------------------------- 账号关联

/** 读取游客与账号的关联记录。 */
export async function getAccountLink(guestId: string, userId: string): Promise<AccountLink | null> {
  await openDatabase()
  return (await db.accountLinks.get(`${guestId}::${userId}`)) ?? null
}

/** 建立游客与账号的关联。重复调用不会产生第二条记录。 */
export async function linkAccount(guestId: string, userId: string): Promise<AccountLink> {
  await openDatabase()
  const id = `${guestId}::${userId}`
  const existing = await db.accountLinks.get(id)
  if (existing) return existing

  const link: AccountLink = {
    id,
    guestId,
    userId,
    linkedAt: Date.now(),
  }
  await db.accountLinks.put(link)
  return link
}

/** 列出某个账号已关联的所有游客身份。 */
export async function getLinkedGuests(userId: string): Promise<AccountLink[]> {
  await openDatabase()
  return db.accountLinks.where('userId').equals(userId).toArray()
}

// ---------------------------------------------------------------- 同步状态

/** 读取某个账号某张表的同步状态。 */
export async function getSyncState(userId: string, tableName: SyncTable): Promise<SyncState | null> {
  await openDatabase()
  return (await db.syncState.get(`${userId}::${tableName}`)) ?? null
}

/** 写入同步状态。 */
export async function putSyncState(
  userId: string,
  tableName: SyncTable,
  lastSyncedCursor: number,
): Promise<void> {
  await openDatabase()
  const id = `${userId}::${tableName}`
  const existing = await db.syncState.get(id)
  const now = Date.now()
  await db.syncState.put({
    id,
    userId,
    tableName,
    lastSyncedAt: now,
    // 游标只增不减，避免时钟回拨导致重复拉取。
    lastSyncedCursor: Math.max(existing?.lastSyncedCursor ?? 0, lastSyncedCursor),
  })
}

/** 列出某个账号的所有同步状态。 */
export async function getAllSyncStates(userId: string): Promise<SyncState[]> {
  await openDatabase()
  return db.syncState.where('userId').equals(userId).toArray()
}

/** 生成一个新的队列项主键（供外部构造队列项使用）。 */
export function createSyncQueueId(): string {
  return createUuid()
}
