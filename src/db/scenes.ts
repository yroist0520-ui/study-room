import { db, openDatabase } from '@/services/database'
import type { SceneFavoriteRecord } from '@/types'
import { trackLocalChange } from '@/features/sync/services/syncTracker'

/**
 * 场景收藏与最近浏览的数据访问层。
 *
 * 设计要点：
 * - 收藏是真实的用户数据，存放在 IndexedDB，并纳入云端同步（scene_favorites）。
 * - 最近浏览是纯本地的浏览历史，不上云；保存在 localStorage 中，
 *   但同样按 scopeId 隔离，避免跨账号互相看到对方的浏览轨迹。
 * - 所有函数都以 scopeId 为第一参数，严格限定在当前作用域内。
 */

/** 最近浏览最多保留的条数。 */
const RECENT_LIMIT = 8

/** localStorage 中最近浏览记录的键（按作用域隔离）。 */
function recentKey(scopeId: string): string {
  return `study-room:recent-scenes:${scopeId}`
}

// ---------------------------------------------------------------- 收藏

/** 读取当前作用域收藏的全部场景 ID。 */
export async function getFavoriteSceneIds(scopeId: string): Promise<string[]> {
  if (!scopeId) return []
  await openDatabase()
  const records = await db.sceneFavorites.where('guestId').equals(scopeId).toArray()
  return records.map((record) => record.sceneId).filter((sceneId) => Boolean(sceneId))
}

/** 判断某个场景是否已被收藏。 */
export async function isSceneFavorite(scopeId: string, sceneId: string): Promise<boolean> {
  if (!scopeId || !sceneId) return false
  await openDatabase()
  const record = await db.sceneFavorites.get(`${scopeId}::${sceneId}`)
  return Boolean(record)
}

/**
 * 切换收藏状态。
 * @returns 切换后的状态：true 表示已收藏。
 */
export async function toggleSceneFavorite(
  scopeId: string,
  sceneId: string,
): Promise<{ favorited: boolean }> {
  if (!scopeId || !sceneId) throw new Error('收藏失败：数据作用域或场景无效')
  await openDatabase()

  const id = `${scopeId}::${sceneId}`
  const existing = await db.sceneFavorites.get(id)

  if (existing) {
    await db.sceneFavorites.delete(id)
    await trackLocalChange('scene_favorites', id, null, 'delete')
    return { favorited: false }
  }

  const record: SceneFavoriteRecord = {
    id,
    guestId: scopeId,
    sceneId,
    createdAt: Date.now(),
  }
  await db.sceneFavorites.put(record)
  await trackLocalChange('scene_favorites', record.id, record)
  return { favorited: true }
}

// ---------------------------------------------------------------- 最近浏览

/** 读取最近浏览的场景 ID，按最近优先。 */
export function getRecentSceneIds(scopeId: string): string[] {
  if (!scopeId) return []
  try {
    const raw = window.localStorage.getItem(recentKey(scopeId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

/**
 * 记录一次场景访问。
 * 重复访问同一场景会把它移到最前面；超过上限的旧记录被丢弃。
 */
export function recordSceneVisit(scopeId: string, sceneId: string): void {
  if (!scopeId || !sceneId) return
  try {
    const current = getRecentSceneIds(scopeId).filter((id) => id !== sceneId)
    const next = [sceneId, ...current].slice(0, RECENT_LIMIT)
    window.localStorage.setItem(recentKey(scopeId), JSON.stringify(next))
  } catch {
    // 忽略：最近浏览只是辅助信息，写不进去不影响主流程。
  }
}

/** 清空当前作用域的最近浏览记录。 */
export function clearRecentScenes(scopeId: string): void {
  if (!scopeId) return
  try {
    window.localStorage.removeItem(recentKey(scopeId))
  } catch {
    // 忽略
  }
}
