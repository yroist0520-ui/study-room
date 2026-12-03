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
import { computeCloudKey } from './mappers'
import { pushTable } from './syncEngine'
import { getAccountLink, linkAccount } from './syncQueue'
import type { MigrationSummary, MigrationTableDetail } from '../types'

/**
 * 游客数据迁移。
 *
 * 流程严格遵循需求：
 * 1. 登录成功 → 2. 读取本地数据作用域 → 3. 读取该作用域下的全部待迁移数据
 * 4. 检查云端是否已存在 → 5. 按稳定 ID 幂等迁移 → 6. 验证数量与关键字段
 * 7. 关联本地数据到当前账号 → 8. 保留本地副本。
 *
 * ## 跨账号隔离（P0 安全约束）
 *
 * 迁移**只能**读取「当前作用域」下的记录。
 * 作用域由 `resolveAccountScope` 分配：同一台设备上先后登录两个账号时，
 * 第二个账号拥有独立作用域，因此 `buildPlans(scopeId)` 读不到第一个账号的数据，
 * 也就不会把它上传到第二个账号的云端。
 *
 * 硬性约束：
 * - 绝不删除 IndexedDB 中的任何数据。
 * - 不限条数，所有记录都要迁移。
 * - 单表失败不影响其他表。
 * - 失败可恢复：已成功的部分不会重复上传（幂等主键）。
 */

/** 每张表在迁移中的处理方式。 */
interface TableMigrationPlan {
  table: SyncTable
  read: () => Promise<unknown[]>
}

export interface MigrationOptions {
  userId: string
  /** 当前账号的数据作用域；迁移只读取该作用域下的记录。 */
  scopeId: string
  adapter?: CloudAdapter | null
  /** 是否在迁移前先拉取云端已有数据（用于判断「已存在记录数」） */
  preflight?: boolean
}

/** 构造各表的读取计划。 */
function buildPlans(scopeId: string): TableMigrationPlan[] {
  return [
    {
      table: 'study_sessions',
      read: async () => {
        await openDatabase()
        return db.studySessions.where('guestId').equals(scopeId).toArray()
      },
    },
    {
      table: 'study_tasks',
      read: async () => {
        await openDatabase()
        return db.studyTasks.where('guestId').equals(scopeId).toArray()
      },
    },
    {
      table: 'scene_favorites',
      read: async () => {
        await openDatabase()
        return db.sceneFavorites.where('guestId').equals(scopeId).toArray()
      },
    },
    {
      table: 'room_configs',
      read: async () => {
        await openDatabase()
        return db.roomConfigs.where('guestId').equals(scopeId).toArray()
      },
    },
    {
      table: 'user_companions',
      read: async () => {
        await openDatabase()
        return db.userCompanions.where('guestId').equals(scopeId).toArray()
      },
    },
    {
      table: 'guard_settings',
      read: async () => {
        await openDatabase()
        const record = await db.guardSettings.get(scopeId)
        return record ? [record] : []
      },
    },
    {
      table: 'user_preferences',
      read: async () => {
        await openDatabase()
        const record = await db.userPreferences.get(scopeId)
        return record ? [record] : []
      },
    },
  ]
}

/**
 * 读取云端某表已存在的记录业务键集合。
 *
 * 键的算法必须与本地侧完全一致，否则「已存在」的判断会失效：
 * - 收藏用 scene_id（云端表没有 local_id 列）；
 * - 单例表（监督官设置、用户偏好）云端没有 local_id，固定用 'singleton'；
 * - 其余表用 local_id。
 */
async function readRemoteKeys(adapter: CloudAdapter, table: SyncTable): Promise<Set<string>> {
  const rows = await adapter.pull(table)
  const keys = new Set<string>()
  for (const row of rows) {
    let key: string
    if (table === 'scene_favorites') {
      key = String(row.scene_id ?? '')
    } else if (table === 'guard_settings' || table === 'user_preferences') {
      key = 'singleton'
    } else {
      key = String(row.local_id ?? row.id ?? '')
    }
    if (key) keys.add(key)
  }
  return keys
}

/**
 * 执行游客数据迁移。
 * 无论成功与否都不会删除本地数据。
 */
export async function migrateGuestData(options: MigrationOptions): Promise<MigrationSummary> {
  const { userId, scopeId } = options
  const adapter = options.adapter ?? getCloudAdapter()

  const summary: MigrationSummary = {
    total: 0,
    migrated: 0,
    skipped: 0,
    failed: 0,
    pending: 0,
    details: [],
    errors: [],
  }

  if (!adapter) {
    summary.errors.push('未配置云端服务，无法迁移游客数据')
    return summary
  }

  if (!scopeId) {
    summary.errors.push('数据作用域尚未就绪，无法迁移')
    return summary
  }

  const plans = buildPlans(scopeId)

  for (const plan of plans) {
    const detail: MigrationTableDetail = {
      tableName: plan.table,
      total: 0,
      migrated: 0,
      skipped: 0,
      failed: 0,
    }

    try {
      const records = await plan.read()
      detail.total = records.length
      summary.total += records.length

      if (records.length === 0) {
        summary.details.push(detail)
        continue
      }

      // 第四步：检查云端是否已存在相同记录。
      let remoteKeys = new Set<string>()
      if (options.preflight !== false) {
        try {
          remoteKeys = await readRemoteKeys(adapter, plan.table)
        } catch (error) {
          // 预检失败不阻断上传，上传本身是幂等的。
          summary.errors.push(
            `${plan.table} 预检失败：${error instanceof Error ? error.message : String(error)}`,
          )
        }
      }

      // 第五步：按稳定 ID 幂等迁移。
      // 判断「云端是否已存在」必须使用与云端一致的稳定业务键，
      // 而不是本地主键 —— 收藏的本地主键含 scopeId，单例表的本地主键就是 scopeId，
      // 直接用本地主键会导致永远匹配不上，重复迁移。
      const toUpload = records.filter((record) => {
        const key = computeCloudKey(plan.table, record as object)
        if (remoteKeys.has(key)) {
          detail.skipped += 1
          summary.skipped += 1
          return false
        }
        return true
      })

      if (toUpload.length > 0) {
        const result = await pushTable(adapter, userId, plan.table, toUpload)
        detail.migrated = result.pushed
        detail.failed = result.failed
        summary.migrated += result.pushed
        summary.failed += result.failed
        if (result.failed > 0) {
          summary.errors.push(`${plan.table} 有 ${result.failed} 条记录上传失败，可稍后重试`)
        }
      }

      summary.details.push(detail)
    } catch (error) {
      // 单张表失败不影响其他表。
      const message = error instanceof Error ? error.message : String(error)
      detail.failed += 1
      summary.failed += 1
      summary.errors.push(`${plan.table} 迁移失败：${message}`)
      summary.details.push(detail)
    }
  }

  // 第七步：把本地数据关联到当前账号（幂等）。
  try {
    await linkAccount(scopeId, userId)
  } catch (error) {
    summary.errors.push(
      `账号关联失败：${error instanceof Error ? error.message : String(error)}`,
    )
  }

  // 第八步：本地副本保留。显式确认本地数据仍然存在。
  try {
    const localCount = await countLocalRecords(scopeId)
    summary.pending = Math.max(0, summary.total - localCount)
    if (localCount === 0 && summary.total > 0) {
      summary.errors.push('本地数据副本缺失，请检查迁移过程')
    }
  } catch (error) {
    summary.errors.push(
      `本地数据校验失败：${error instanceof Error ? error.message : String(error)}`,
    )
  }

  return summary
}

/** 统计本地仍然保留的记录数（用于验证迁移没有破坏本地副本）。 */
export async function countLocalRecords(scopeId: string): Promise<number> {
  await openDatabase()
  const [sessions, tasks, favorites, rooms, companions, guard, prefs] = await Promise.all([
    db.studySessions.where('guestId').equals(scopeId).count(),
    db.studyTasks.where('guestId').equals(scopeId).count(),
    db.sceneFavorites.where('guestId').equals(scopeId).count(),
    db.roomConfigs.where('guestId').equals(scopeId).count(),
    db.userCompanions.where('guestId').equals(scopeId).count(),
    db.guardSettings.get(scopeId).then((r) => (r ? 1 : 0)),
    db.userPreferences.get(scopeId).then((r) => (r ? 1 : 0)),
  ])
  return sessions + tasks + favorites + rooms + companions + guard + prefs
}

/** 判断该作用域是否已经迁移到某个账号（避免重复迁移）。 */
export async function hasMigrated(scopeId: string, userId: string): Promise<boolean> {
  const link = await getAccountLink(scopeId, userId)
  return link !== null
}

/** 类型断言辅助：让迁移函数能安全访问各表记录的公共字段。 */
export function asRecordList<T extends { id: string }>(value: unknown): T[] {
  return (value ?? []) as T[]
}

export type { StudySessionRecord, StudyTaskRecord, SceneFavoriteRecord, RoomConfigRecord, CompanionConfig, GuardSettings, UserPreferencesRecord }
