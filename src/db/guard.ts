import { db, openDatabase } from '@/services/database'
import type { GuardEvent, GuardEventType, GuardSettings } from '@/types'
import { createUuid } from '@/utils/uuid'
import { trackLocalChange } from '@/features/sync/services/syncTracker'

/**
 * 监督官数据访问层。
 * 隐私约束：只持久化「事件类型 + 时间戳 + 时长」，不写入任何键盘输入、
 * 访问的网址、其他应用信息或摄像头数据。
 */

/** 默认设置：监督官默认关闭，强度为温柔，无交互提醒间隔 20 分钟。 */
export function buildDefaultGuardSettings(scopeId: string): GuardSettings {
  return {
    id: scopeId,
    guestId: scopeId,
    enabled: false,
    level: 'quiet',
    visibilityAlert: true,
    idleAlert: true,
    focusCompleteAlert: true,
    breakCompleteAlert: true,
    reminderInterval: 20,
    cameraPreference: false,
    updatedAt: Date.now(),
  }
}

/** 补齐可能缺失的字段，避免旧记录读到 undefined。 */
function normalizeSettings(record: GuardSettings): GuardSettings {
  const defaults = buildDefaultGuardSettings(record.guestId)
  return {
    ...defaults,
    ...record,
    level: record.level ?? defaults.level,
    reminderInterval: record.reminderInterval ?? defaults.reminderInterval,
  }
}

/** 读取当前游客的监督设置；不存在时写入默认记录。 */
export async function getGuardSettings(scopeId: string): Promise<GuardSettings> {
  await openDatabase()
  const record = await db.guardSettings.get(scopeId)
  if (!record) {
    const defaults = buildDefaultGuardSettings(scopeId)
    await db.guardSettings.put(defaults)
    return defaults
  }
  return normalizeSettings(record)
}

/** 局部更新监督设置并持久化。 */
export async function updateGuardSettings(
  scopeId: string,
  patch: Partial<Omit<GuardSettings, 'id' | 'guestId'>>,
): Promise<GuardSettings> {
  const current = await getGuardSettings(scopeId)
  const next: GuardSettings = { ...current, ...patch, id: scopeId, guestId: scopeId, updatedAt: Date.now() }
  await openDatabase()
  await db.guardSettings.put(next)
  await trackLocalChange('guard_settings', next.id, next)
  return next
}

/** 记录一条监督事件。调用方负责去重，避免高频写入。 */
export async function recordGuardEvent(
  scopeId: string,
  eventType: GuardEventType,
  options: { roomId?: string | null; duration?: number | null; occurredAt?: number } = {},
): Promise<GuardEvent> {
  await openDatabase()
  const now = Date.now()
  const event: GuardEvent = {
    id: createUuid(),
    guestId: scopeId,
    roomId: options.roomId ?? null,
    eventType,
    occurredAt: options.occurredAt ?? now,
    duration: options.duration ?? null,
    createdAt: now,
  }
  await db.guardEvents.put(event)
  return event
}

/** 读取最近的监督事件，用于设置页展示真实历史。 */
export async function getRecentGuardEvents(scopeId: string, limit = 20): Promise<GuardEvent[]> {
  await openDatabase()
  const events = await db.guardEvents.where('guestId').equals(scopeId).toArray()
  return events.sort((a, b) => b.occurredAt - a.occurredAt).slice(0, limit)
}

/** 清理旧事件，避免数据库无限增长；保留最近 keep 条。 */
export async function pruneGuardEvents(scopeId: string, keep = 200): Promise<void> {
  await openDatabase()
  const count = await db.guardEvents.where('guestId').equals(scopeId).count()
  if (count <= keep) return
  const all = await db.guardEvents.where('guestId').equals(scopeId).toArray()
  const outdated = all.sort((a, b) => a.occurredAt - b.occurredAt).slice(0, count - keep)
  await db.guardEvents.bulkDelete(outdated.map((event) => event.id))
}
