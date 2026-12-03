import { db, openDatabase } from '@/services/database'
import type { SyncConflict, SyncTable } from '../types'

/**
 * 冲突副本存储。
 *
 * 当同一条记录在两台设备上被改到无法安全合并时，
 * 把双方内容都保存下来，供用户查看与选择，绝不静默丢弃任何一方的数据。
 */

/** 保存一条冲突副本。同一记录重复冲突时更新现有记录。 */
export async function saveConflictCopy(
  userId: string,
  tableName: SyncTable,
  recordId: string,
  localRecord: unknown,
  remoteRow: Record<string, unknown>,
): Promise<SyncConflict> {
  await openDatabase()
  const id = `${userId}::${tableName}::${recordId}`
  const existing = await db.syncConflicts.get(id)

  const conflict: SyncConflict = {
    id,
    userId,
    tableName,
    recordId,
    localPayload: localRecord ? JSON.stringify(localRecord) : null,
    remotePayload: JSON.stringify(remoteRow),
    localUpdatedAt:
      localRecord && typeof localRecord === 'object' && 'updatedAt' in localRecord
        ? Number((localRecord as { updatedAt: unknown }).updatedAt)
        : null,
    remoteUpdatedAt: Number(remoteRow.client_updated_at ?? 0) || null,
    detectedAt: existing?.detectedAt ?? Date.now(),
    resolved: false,
  }

  await db.syncConflicts.put(conflict)
  return conflict
}

/** 列出某个账号未解决的冲突。 */
export async function listUnresolvedConflicts(userId: string): Promise<SyncConflict[]> {
  await openDatabase()
  const items = await db.syncConflicts.where('userId').equals(userId).toArray()
  return items.filter((item) => !item.resolved).sort((a, b) => b.detectedAt - a.detectedAt)
}

/** 标记冲突已处理。 */
export async function resolveConflictCopy(id: string): Promise<void> {
  await openDatabase()
  const record = await db.syncConflicts.get(id)
  if (!record) return
  await db.syncConflicts.put({ ...record, resolved: true })
}
