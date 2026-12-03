import type { ConflictResolution, SyncTable } from '../types'

/**
 * 冲突处理策略。
 *
 * 原则：
 * - 时间戳不是唯一依据。收藏这类集合型数据用并集合并，不比较时间。
 * - 已结束的学习记录是历史事实，原则上不覆盖。
 * - 无法安全合并时保留冲突副本并提示用户，绝不静默丢弃。
 */

/** 每张表采用的冲突策略。 */
export const CONFLICT_STRATEGY: Record<SyncTable, ConflictResolution<unknown>['strategy']> = {
  // 学习记录：按稳定 ID 去重；已结束的记录以本地为准，不被云端旧值覆盖。
  study_sessions: 'keep-local',
  // 任务：按 updated_at 判断最新版本。
  study_tasks: 'newest-wins',
  // 收藏：集合合并，双方都保留。
  scene_favorites: 'merge-set',
  // 房间配置：按 updated_at，同时保留另一台设备尚未同步的修改。
  room_configs: 'newest-wins',
  // 人物配置：按 updated_at。
  user_companions: 'newest-wins',
  // 设置类数据：最后更新时间优先。
  guard_settings: 'newest-wins',
  user_preferences: 'newest-wins',
}

/** 可比较的记录形状。 */
export interface ComparableRecord {
  id: string
  updatedAt?: number
  createdAt?: number
  status?: string
}

/**
 * 比较两条记录的更新时间。
 * 返回正数表示 a 更新，负数表示 b 更新，0 表示相同或无法比较。
 */
export function compareUpdatedAt(a: ComparableRecord, b: ComparableRecord): number {
  const left = a.updatedAt ?? a.createdAt ?? 0
  const right = b.updatedAt ?? b.createdAt ?? 0
  return left - right
}

/**
 * 判定单条记录的冲突结果。
 *
 * @param local 本地记录
 * @param remote 云端记录
 * @param table 目标表
 */
export function resolveConflict<T extends ComparableRecord>(
  local: T | null,
  remote: T | null,
  table: SyncTable,
): ConflictResolution<T> {
  const strategy = CONFLICT_STRATEGY[table]

  // 只有一边存在：直接采用存在的那边，不算冲突。
  if (!local && !remote) {
    throw new Error('冲突判定需要至少一条记录')
  }
  if (!local) {
    return { winner: remote as T, strategy, conflicted: false }
  }
  if (!remote) {
    return { winner: local, strategy, conflicted: false }
  }

  // 学习记录：已结束的历史记录原则上不覆盖。
  if (table === 'study_sessions') {
    const localEnded = local.status === 'completed' || local.status === 'interrupted'
    if (localEnded) {
      // 本地已结束的记录与云端不一致时保留本地，并在结果中标记冲突供用户查看。
      const differed = local.updatedAt !== remote.updatedAt
      return { winner: local, strategy: 'keep-local', conflicted: differed }
    }
    const order = compareUpdatedAt(local, remote)
    if (order >= 0) return { winner: local, strategy, conflicted: false }
    return { winner: remote, strategy, conflicted: false }
  }

  // 任务：按更新时间判断最新版本；相同则保留本地。
  const order = compareUpdatedAt(local, remote)
  if (order > 0) {
    return { winner: local, strategy, conflicted: true }
  }
  if (order < 0) {
    return { winner: remote, strategy, conflicted: true }
  }
  // 时间戳完全一致：内容仍然可能不同，交由内容比较决定。
  const same = JSON.stringify(local) === JSON.stringify(remote)
  return { winner: local, strategy, conflicted: !same }
}

/**
 * 集合合并：返回两侧的并集，按 ID 去重。
 * 用于场景收藏这类「有或无」的数据，任何一侧的收藏都不该被丢弃。
 */
export function mergeSets<T extends { id: string }>(local: T[], remote: T[]): T[] {
  const merged = new Map<string, T>()
  local.forEach((item) => merged.set(item.id, item))
  remote.forEach((item) => {
    if (!merged.has(item.id)) merged.set(item.id, item)
  })
  return [...merged.values()]
}

/**
 * 检测两条记录在业务字段上是否存在实质差异。
 * 用于判断「时间戳相同但内容不同」的真实冲突。
 */
export function hasContentDifference<T extends object>(a: T, b: T): boolean {
  const strip = (value: Record<string, unknown>) => {
    const copy = { ...value }
    delete copy.updatedAt
    delete copy.createdAt
    return JSON.stringify(Object.keys(copy).sort().map((key) => [key, copy[key]]))
  }
  return strip(a as Record<string, unknown>) !== strip(b as Record<string, unknown>)
}
