import { db, openDatabase } from '@/services/database'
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
import { getCloudAdapter, type CloudAdapter } from './cloudAdapter'
import { resolveConflict } from './conflictResolver'
import { saveConflictCopy } from './conflictStore'
import {
  fromCloudCompanion,
  fromCloudFavorite,
  fromCloudGuardSettings,
  fromCloudPreferences,
  fromCloudRoom,
  fromCloudSession,
  fromCloudTask,
  toCloudCompanion,
  toCloudFavorite,
  toCloudGuardSettings,
  toCloudPreferences,
  toCloudRoom,
  toCloudSession,
  toCloudTask,
  type CloudRow,
} from './mappers'
import {
  completeSyncTask,
  failSyncTask,
  getAllSyncTasks,
  getSyncCounts,
  getSyncState,
  putSyncState,
} from './syncQueue'
import { useSyncStore } from '@/stores/syncStore'

/**
 * 同步引擎。
 *
 * 本地优先：所有写入先落 IndexedDB，再进入队列；同步失败时本地数据一律保留。
 * 幂等：云端主键由业务键派生，重复上传不会产生重复行。
 * 账号隔离：所有队列操作都按 userId 过滤，不会跨账号执行。
 */

/** 判断当前是否处于离线状态。 */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

/**
 * 读取某个账号在某张本地表下的全部记录。
 * 单例表（guard_settings / user_preferences）以 scopeId 为主键，需单独处理。
 */
async function readLocalRecords<T>(table: SyncTable, scopeId: string): Promise<T[]> {
  await openDatabase()
  switch (table) {
    case 'study_sessions':
      return (await db.studySessions.where('guestId').equals(scopeId).toArray()) as T[]
    case 'study_tasks':
      return (await db.studyTasks.where('guestId').equals(scopeId).toArray()) as T[]
    case 'scene_favorites':
      return (await db.sceneFavorites.where('guestId').equals(scopeId).toArray()) as T[]
    case 'room_configs':
      return (await db.roomConfigs.where('guestId').equals(scopeId).toArray()) as T[]
    case 'user_companions':
      return (await db.userCompanions.where('guestId').equals(scopeId).toArray()) as T[]
    case 'guard_settings':
      return ((await db.guardSettings.get(scopeId)) ? [await db.guardSettings.get(scopeId)!] : []) as T[]
    case 'user_preferences':
      return ((await db.userPreferences.get(scopeId)) ? [await db.userPreferences.get(scopeId)!] : []) as T[]
    default:
      return []
  }
}

/** 把本地记录写成云端行。 */
function toCloudRow(table: SyncTable, userId: string, record: unknown): CloudRow {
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

/** 把云端行写回本地 IndexedDB。 */
async function writeLocalRecord(table: SyncTable, scopeId: string, row: CloudRow): Promise<void> {
  await openDatabase()
  switch (table) {
    case 'study_sessions':
      await db.studySessions.put(fromCloudSession(row, scopeId))
      return
    case 'study_tasks':
      await db.studyTasks.put(fromCloudTask(row, scopeId))
      return
    case 'scene_favorites':
      await db.sceneFavorites.put(fromCloudFavorite(row, scopeId))
      return
    case 'room_configs':
      await db.roomConfigs.put(fromCloudRoom(row, scopeId))
      return
    case 'user_companions':
      await db.userCompanions.put(fromCloudCompanion(row, scopeId))
      return
    case 'guard_settings':
      await db.guardSettings.put(fromCloudGuardSettings(row, scopeId))
      return
    case 'user_preferences':
      await db.userPreferences.put(fromCloudPreferences(row, scopeId))
      return
    default:
      throw new Error(`未知的同步表：${table}`)
  }
}

/** 从云端行读取其稳定业务 ID（用于与本地记录对齐）。 */
/**
 * 从云端行读取其稳定业务 ID（用于与本地记录对齐）。
 * 收藏用 sceneId，单例表用固定键，其余用 local_id。
 */
function cloudBusinessId(table: SyncTable, row: CloudRow): string {
  if (table === 'scene_favorites') {
    return String(row.scene_id ?? '')
  }
  // 单例表的本地主键是设备相关的 scopeId，改用固定键保证跨设备对齐。
  if (table === 'guard_settings' || table === 'user_preferences') {
    return 'singleton'
  }
  return String(row.local_id ?? row.id)
}

/**
 * 计算本地记录的稳定业务键，与云端保持同一套规则。
 */
function localBusinessKey(table: SyncTable, record: { id: string; sceneId?: string | null }): string {
  if (table === 'scene_favorites') return record.sceneId ?? record.id
  if (table === 'guard_settings' || table === 'user_preferences') return 'singleton'
  return record.id
}

/** 把云端行转换成可比较的记录形状。 */
function toComparable(row: CloudRow, businessId: string) {
  return {
    id: businessId,
    updatedAt: Number(row.client_updated_at ?? 0),
    createdAt: Number(row.client_created_at ?? 0),
    status: (row.status as string | undefined) ?? undefined,
  }
}

/** 单次同步的结果。 */
export interface SyncRunResult {
  pushed: number
  pulled: number
  conflicts: number
  failed: number
  skipped: boolean
  reason?: string
}

/**
 * 执行一次完整同步：先推送队列，再拉取云端数据合并回本地。
 */
export async function runSync(options: {
  userId: string
  /** 当前账号的数据作用域：本地读写与云端回写都限定在该作用域内。 */
  scopeId: string
  adapter?: CloudAdapter | null
  /** 只处理指定表（迁移时按表推进） */
  tables?: SyncTable[]
}): Promise<SyncRunResult> {
  const { userId, scopeId } = options
  const adapter = options.adapter ?? getCloudAdapter()

  if (!adapter) {
    const result: SyncRunResult = {
      pushed: 0,
      pulled: 0,
      conflicts: 0,
      failed: 0,
      skipped: true,
      reason: '未配置云端服务',
    }
    useSyncStore.getState().setStatus('idle', '未配置云端服务，同步已暂停')
    return result
  }

  if (isOffline()) {
    useSyncStore.getState().markOffline()
    const counts = await getSyncCounts(userId)
    useSyncStore.getState().setCounts(counts.pending, counts.failed)
    return { pushed: 0, pulled: 0, conflicts: 0, failed: 0, skipped: true, reason: '当前离线' }
  }

  const store = useSyncStore.getState()
  store.setSyncing(true)
  store.setStatus('syncing', '正在同步…')

  let pushed = 0
  let pulled = 0
  let conflicts = 0
  let failed = 0

  try {
    // ---------------------------------------------------- 推送队列
    const queue = await getAllSyncTasks(userId)
    const ready = queue.filter(
      (item) =>
        // 挂起任务属于「当前不可执行」，绝不能被本账号上传。
        item.status !== 'suspended' &&
        item.status !== 'failed' &&
        item.nextAttemptAt <= Date.now(),
    )

    for (const item of ready) {
      try {
        if (item.operation === 'delete') {
          // 删除操作的 payload 里保存的是云端主键。
          const payload = JSON.parse(item.payload) as { id?: string }
          if (payload.id) {
            await adapter.remove(item.tableName, [payload.id])
          }
        } else {
          const payload = JSON.parse(item.payload) as CloudRow
          await adapter.upsert(item.tableName, [payload])
        }
        await completeSyncTask(item.id)
        pushed += 1
      } catch (error) {
        failed += 1
        await failSyncTask(item.id, error instanceof Error ? error.message : String(error))
      }
    }

    // ---------------------------------------------------- 拉取云端并合并
    const tables: SyncTable[] = options.tables ?? [
      'study_sessions',
      'study_tasks',
      'scene_favorites',
      'room_configs',
      'user_companions',
      'guard_settings',
      'user_preferences',
    ]

    for (const table of tables) {
      try {
        const remoteRows = await adapter.pull(table)
        const localRecords = await readLocalRecords<{
          id: string
          sceneId?: string | null
          updatedAt?: number
          createdAt?: number
        }>(table, scopeId)

        // 用稳定业务键索引本地记录，保证与云端对齐。
        const localByKey = new Map(
          localRecords.map((record) => [localBusinessKey(table, record), record]),
        )

        let cursor = 0

        for (const row of remoteRows) {
          const businessId = cloudBusinessId(table, row)
          const remoteComparable = toComparable(row, businessId)
          const localRecord = localByKey.get(businessId) ?? null

          cursor = Math.max(cursor, Number(row.client_updated_at ?? 0))

          // 集合型数据：并集合并，双方都保留，任何一侧都不该被丢弃。
          if (table === 'scene_favorites') {
            if (!localRecord) {
              await writeLocalRecord(table, scopeId, row)
              pulled += 1
            }
            continue
          }

          const resolution = resolveConflict(localRecord, remoteComparable, table)
          if (resolution.conflicted) {
            conflicts += 1
            // 无法安全合并时保留冲突副本并提示，绝不静默丢弃。
            await saveConflictCopy(userId, table, businessId, localRecord, row)
          }

          // 本地缺失时直接接收云端数据；本地胜出时保留本地。
          if (!localRecord || resolution.winner === remoteComparable) {
            await writeLocalRecord(table, scopeId, row)
            pulled += 1
          }
        }

        await putSyncState(userId, table, cursor)
      } catch (error) {
        failed += 1
        const message = error instanceof Error ? error.message : String(error)
        useSyncStore.getState().markError(message)
      }
    }

    const counts = await getSyncCounts(userId)
    useSyncStore.getState().setCounts(counts.pending, counts.failed)

    // 只有在没有任何失败时才报告成功。
    if (failed > 0) {
      useSyncStore.getState().markError(`${failed} 项同步失败，本地数据已保留`)
      return { pushed, pulled, conflicts, failed, skipped: false }
    }

    useSyncStore.getState().markSuccess(Date.now())
    return { pushed, pulled, conflicts, failed, skipped: false }
  } catch (error) {
    failed += 1
    const message = error instanceof Error ? error.message : String(error)
    useSyncStore.getState().markError(message)
    return { pushed, pulled, conflicts, failed, skipped: false }
  }
}

/**
 * 把一张本地表的全部记录推送到云端（迁移用）。
 * 依赖幂等主键，重复执行不会产生重复数据。
 */
export async function pushTable(
  adapter: CloudAdapter,
  userId: string,
  table: SyncTable,
  records: unknown[],
): Promise<{ pushed: number; failed: number }> {
  let pushed = 0
  let failed = 0
  const rows = records.map((record) => toCloudRow(table, userId, record))
  if (rows.length === 0) return { pushed, failed }

  // 分批上传，单批失败不影响其他批次。
  const BATCH_SIZE = 50
  for (let index = 0; index < rows.length; index += BATCH_SIZE) {
    const batch = rows.slice(index, index + BATCH_SIZE)
    try {
      await adapter.upsert(table, batch)
      pushed += batch.length
    } catch (error) {
      failed += batch.length
      console.warn(`[sync] ${table} 第 ${index / BATCH_SIZE + 1} 批上传失败：`, error)
    }
  }
  return { pushed, failed }
}

/** 读取某个账号某张表的同步游标。 */
export async function readSyncCursor(userId: string, table: SyncTable): Promise<number> {
  const state = await getSyncState(userId, table)
  return state?.lastSyncedCursor ?? 0
}
