import { STORAGE_KEYS } from './keys'
import { createUuid } from '@/utils/uuid'

/**
 * 账号 → 本地数据作用域（scope）的映射。
 *
 * ## 为什么需要「作用域」而不是直接用 guestId
 *
 * 本地 IndexedDB 的所有业务表都以 `guestId` 作为归属列。
 * 历史上 guestId 是「设备级」标识（存放在 localStorage，退出登录也不变），
 * 于是同一台设备上先后登录两个账号时，第二个账号会把第一个账号留在
 * 本地的数据一起上传到自己的云端 —— 这是跨账号数据泄露。
 *
 * ## 现在的规则
 *
 * - 设备有一个「游客作用域」= 设备 guest UUID。
 * - **第一个**登录的账号认领该游客作用域：它的作用域就是设备 guest UUID，
 *   因此游客时期产生的数据天然属于它，迁移语义保持不变。
 * - 之后登录的其它账号各自获得一个全新的独立作用域，
 *   它们的本地数据与前一个账号完全隔离，既读不到也传不走。
 * - 作用域映射持久化在 localStorage，退出登录后重新登录仍拿到同一作用域。
 *
 * 该映射只保存 UUID 字符串，不含任何业务数据或隐私信息。
 */

/** userId → scopeId */
type ScopeMap = Record<string, string>

function readMap(): ScopeMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.accountScopes)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const map: ScopeMap = {}
    for (const [userId, scopeId] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof userId === 'string' && typeof scopeId === 'string' && scopeId) {
        map[userId] = scopeId
      }
    }
    return map
  } catch {
    return {}
  }
}

function writeMap(map: ScopeMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.accountScopes, JSON.stringify(map))
  } catch {
    // 忽略：隐私模式下写不进去时退化为「本次会话内生效」。
  }
}

/** 已经被某个账号认领的作用域集合。 */
function claimedScopes(map: ScopeMap): Set<string> {
  return new Set(Object.values(map))
}

/**
 * 为某个账号解析它应使用的本地作用域。
 *
 * @param userId 账号 ID
 * @param deviceGuestId 设备游客作用域（未被认领时归首个账号使用）
 */
export function resolveAccountScope(userId: string, deviceGuestId: string): string {
  const map = readMap()

  // 已经分配过：直接复用，保证同一账号在多设备上的本地数据归属稳定。
  const existing = map[userId]
  if (existing) return existing

  // 游客作用域尚未被任何账号认领 → 由当前账号认领。
  // 这样游客时期的数据会跟着这个账号走，符合「游客数据迁移」的预期。
  if (!claimedScopes(map).has(deviceGuestId)) {
    map[userId] = deviceGuestId
    writeMap(map)
    return deviceGuestId
  }

  // 游客作用域已被其它账号认领 → 为当前账号分配独立作用域。
  const scope = createUuid()
  map[userId] = scope
  writeMap(map)
  return scope
}

/** 读取账号已分配的作用域；未分配时返回 null。 */
export function readAccountScope(userId: string): string | null {
  return readMap()[userId] ?? null
}

/**
 * 供测试与诊断使用：返回完整的映射副本。
 */
export function readAllAccountScopes(): ScopeMap {
  return { ...readMap() }
}
