import { db, openDatabase } from '@/services/database'
import type { RoomConfigRecord } from '@/types'
import { createUuid } from '@/utils/uuid'
import { trackLocalChange } from '@/features/sync/services/syncTracker'

export type RoomConfigPatch = Partial<
  Pick<
    RoomConfigRecord,
    | 'sceneId'
    | 'perspective'
    | 'mediaMode'
    | 'ambienceId'
    | 'musicId'
    | 'companionIds'
    | 'name'
    | 'soundEnabled'
    | 'focusMinutes'
    | 'breakMinutes'
  >
>

/** v1 房间记录缺少新字段，读取时补齐默认值，不写回数据库直到用户真正修改配置。 */
function normalizeRoomConfig(record: RoomConfigRecord | undefined): RoomConfigRecord | null {
  if (!record) return null
  return {
    ...record,
    musicId: record.musicId ?? null,
    companionIds: record.companionIds ?? [],
    perspective: record.perspective ?? 'first',
    mediaMode: record.mediaMode ?? 'image',
    soundEnabled: record.soundEnabled ?? true,
  }
}

/** 读取房间；严格按 scopeId 隔离，游客之间不能互相访问。 */
export async function getRoomConfig(scopeId: string, roomId: string): Promise<RoomConfigRecord | null> {
  await openDatabase()
  const record = await db.roomConfigs.get(roomId)
  if (!record || record.guestId !== scopeId) return null
  return normalizeRoomConfig(record)
}

/**
 * 从场景进入私人自习室：同一游客同一场景复用已有私人房间，避免重复创建。
 * roomId 使用 UUID，绝不固定，也不跨游客共享。
 */
export async function getOrCreatePrivateRoom(scopeId: string, sceneId: string): Promise<RoomConfigRecord> {
  await openDatabase()
  const existing = await db.roomConfigs
    .where('guestId')
    .equals(scopeId)
    .filter((room) => room.isPrivate && room.sceneId === sceneId)
    .first()

  if (existing) return normalizeRoomConfig(existing)!

  const now = Date.now()
  const created: RoomConfigRecord = {
    id: createUuid(),
    guestId: scopeId,
    name: 'Private Room',
    sceneId,
    ambienceId: null,
    musicId: null,
    companionIds: [],
    perspective: 'first',
    mediaMode: 'image',
    soundEnabled: true,
    focusMinutes: 25,
    breakMinutes: 5,
    isPrivate: true,
    createdAt: now,
    updatedAt: now,
  }
  await db.roomConfigs.put(created)
  await trackLocalChange('room_configs', created.id, created)
  return created
}

/** 局部更新房间配置，始终刷新 updatedAt；不传 scopeId 不匹配的记录。 */
export async function updateRoomConfig(
  scopeId: string,
  roomId: string,
  patch: RoomConfigPatch,
): Promise<RoomConfigRecord> {
  const current = await getRoomConfig(scopeId, roomId)
  if (!current) throw new Error('房间不存在或无权访问')
  const next: RoomConfigRecord = { ...current, ...patch, updatedAt: Date.now() }
  await db.roomConfigs.put(next)
  await trackLocalChange('room_configs', next.id, next)
  return next
}
