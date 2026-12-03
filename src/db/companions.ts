import { db, openDatabase } from '@/services/database'
import type { Companion, CompanionConfig, InteractionLevel } from '@/types'
import { createUuid } from '@/utils/uuid'
import { companionCatalog } from '@/features/companions/data/companions'
import { trackLocalChange } from '@/features/sync/services/syncTracker'

export type CompanionConfigPatch = Partial<
  Pick<
    CompanionConfig,
    | 'positionX'
    | 'positionY'
    | 'scale'
    | 'isVisible'
    | 'isLocked'
    | 'showInFirstPerson'
    | 'personality'
    | 'interactionLevel'
    | 'zIndex'
  >
>

/** 把公共人物目录写入 IndexedDB；资源是静态数据，重复调用只会覆盖相同主键。 */
export async function ensureCompanionCatalog(): Promise<Companion[]> {
  await openDatabase()
  // 只补缺失或过期的公共记录，不删除用户在数据库中扩展的自定义人物。
  await db.companions.bulkPut(companionCatalog)
  const records = await db.companions.toArray()
  return records.filter((companion) => companion.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function getCompanions(): Promise<Companion[]> {
  return ensureCompanionCatalog()
}

function normalizeConfig(record: CompanionConfig): CompanionConfig {
  return {
    ...record,
    roomId: record.roomId ?? null,
    positionX: record.positionX ?? 0.78,
    positionY: record.positionY ?? 0.72,
    scale: record.scale ?? 1,
    isVisible: record.isVisible ?? true,
    isLocked: record.isLocked ?? false,
    showInFirstPerson: record.showInFirstPerson ?? false,
    personality: record.personality ?? [],
    interactionLevel: record.interactionLevel ?? 'quiet',
    zIndex: record.zIndex ?? 1,
  }
}

/**
 * 读取当前房间可用的人物配置：全局配置提供基础，房间内配置覆盖同名人物。
 * 不同游客按 scopeId 严格隔离。
 */
export async function getCompanionConfigs(scopeId: string, roomId: string | null): Promise<CompanionConfig[]> {
  await openDatabase()
  const all = await db.userCompanions.where('guestId').equals(scopeId).toArray()
  const global = all.filter((config) => config.roomId === null).map(normalizeConfig)
  const room = roomId ? all.filter((config) => config.roomId === roomId).map(normalizeConfig) : []
  const byCompanion = new Map(global.map((config) => [config.companionId, config]))
  room.forEach((config) => byCompanion.set(config.companionId, config))
  return [...byCompanion.values()].sort((a, b) => a.zIndex - b.zIndex)
}

/** 添加人物；同一游客在同一房间重复添加时复用已有配置，不创建重复记录。 */
export async function addCompanionConfig(
  scopeId: string,
  companionId: string,
  roomId: string | null,
): Promise<CompanionConfig> {
  await openDatabase()
  const configs = await db.userCompanions.where('guestId').equals(scopeId).toArray()
  const existing = configs.find((config) => config.companionId === companionId && (config.roomId ?? null) === roomId)
  if (existing) return normalizeConfig(existing)

  const now = Date.now()
  const config: CompanionConfig = {
    id: createUuid(),
    guestId: scopeId,
    companionId,
    roomId,
    positionX: 0.78,
    positionY: 0.72,
    scale: 1,
    isVisible: true,
    isLocked: false,
    showInFirstPerson: false,
    personality: [],
    interactionLevel: 'quiet' as InteractionLevel,
    zIndex: configs.length + 1,
    createdAt: now,
    updatedAt: now,
  }
  await db.userCompanions.put(config)
  await trackLocalChange('user_companions', config.id, config)
  return config
}

export async function updateCompanionConfig(
  scopeId: string,
  id: string,
  patch: CompanionConfigPatch,
): Promise<CompanionConfig> {
  await openDatabase()
  const record = await db.userCompanions.get(id)
  if (!record || record.guestId !== scopeId) throw new Error('人物配置不存在或无权修改')
  const next: CompanionConfig = { ...normalizeConfig(record), ...patch, updatedAt: Date.now() }
  await db.userCompanions.put(next)
  await trackLocalChange('user_companions', next.id, next)
  return next
}

/** 只删除用户配置，不影响公共人物目录与素材。 */
export async function removeCompanionConfig(scopeId: string, id: string): Promise<void> {
  await openDatabase()
  const record = await db.userCompanions.get(id)
  if (!record || record.guestId !== scopeId) throw new Error('人物配置不存在或无权删除')
  await db.userCompanions.delete(id)
  await trackLocalChange('user_companions', id, record, 'delete')
}
