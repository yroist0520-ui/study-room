import type { SyncTable } from '../types'
import { enqueueSyncTask } from './syncQueue'
import { computeCloudIdFromLocalId, toCloudRowFor } from './rowBuilders'
import { useAuthStore } from '@/features/auth/store/authStore'

/**
 * 本地变更追踪。
 *
 * 本地优先流程：先写 IndexedDB，再把变更放入同步队列。
 * 由 src/db 下的写入函数显式调用，避免遗漏任何写入路径。
 *
 * 关键点：
 * - 未登录（游客模式）时不入队，游客数据完全留在本地。
 * - 云端回写本地时必须抑制追踪，否则会形成「拉取 → 入队 → 再上传」的死循环。
 * - 入队失败不影响主流程：本地数据已经保存成功，只是这次没排上队，
 *   后续任意一次同步都会按表做全量比对，遗漏的记录仍会被补传。
 */

/**
 * 抑制标记：云端回写本地时置为 true，避免把刚拉下来的数据重新入队。
 * 使用计数而非布尔值，防止嵌套调用互相干扰。
 */
let suppressionDepth = 0

/** 在云端回写期间执行，期间的本地写入不会入队。 */
export async function withoutTracking<T>(operation: () => Promise<T>): Promise<T> {
  suppressionDepth += 1
  try {
    return await operation()
  } finally {
    suppressionDepth -= 1
  }
}

/** 当前是否处于抑制状态。 */
export function isTrackingSuppressed(): boolean {
  return suppressionDepth > 0
}

/**
 * 判断当前是否应该入队。
 * 只有已登录且持有真实 userId 时才入队。
 */
function currentUserId(): string | null {
  if (isTrackingSuppressed()) return null
  const { isAuthenticated, user, isLoading } = useAuthStore.getState()
  if (isLoading || !isAuthenticated || !user?.id) return null
  return user.id
}

/**
 * 记录一次本地变更。
 *
 * @param tableName 云端表名
 * @param recordId 本地记录主键
 * @param record 变更后的本地记录（删除操作传 null）
 * @param operation upsert 或 delete
 */
export async function trackLocalChange(
  tableName: SyncTable,
  recordId: string,
  record: unknown,
  operation: 'upsert' | 'delete' = 'upsert',
): Promise<void> {
  const userId = currentUserId()
  if (!userId) return
  try {
    // 队列里保存的是可直接上传的云端行，保证重试与幂等重放使用同一形状。
    const payload =
      operation === 'delete'
        ? { id: computeCloudIdFromLocalId(userId, tableName, recordId) }
        : toCloudRowFor(tableName, userId, record)

    await enqueueSyncTask({ userId, tableName, recordId, operation, payload })
  } catch (error) {
    // 入队失败不阻断业务写入：本地数据已保存，下次同步会补齐。
    console.warn('[sync] 变更入队失败：', error)
  }
}
