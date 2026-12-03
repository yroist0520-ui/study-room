import type { GuestIdentity } from '@/types'
import { createUuid, isUuid } from '@/utils/uuid'
import { STORAGE_KEYS } from './keys'

/**
 * 隐私模式下 localStorage 可能抛异常。
 * 此时退化为内存身份，保证页面不崩溃；刷新后身份会变化，这是浏览器限制而非实现缺陷。
 */
let memoryIdentity: GuestIdentity | null = null

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // 忽略：下方仍会返回内存中的身份
  }
}

function remove(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // 忽略
  }
}

/** 读取或首次创建游客身份。同一浏览器刷新后 id 保持不变。 */
export function loadGuestIdentity(): GuestIdentity {
  const storedId = read(STORAGE_KEYS.guestId)
  if (isUuid(storedId)) {
    const rawCreatedAt = Number(read(STORAGE_KEYS.guestCreatedAt))
    const identity: GuestIdentity = {
      id: storedId,
      createdAt: Number.isFinite(rawCreatedAt) && rawCreatedAt > 0 ? rawCreatedAt : Date.now(),
      isGuest: true,
    }
    memoryIdentity = identity
    return identity
  }

  const identity: GuestIdentity = {
    id: createUuid(),
    createdAt: Date.now(),
    isGuest: true,
  }
  write(STORAGE_KEYS.guestId, identity.id)
  write(STORAGE_KEYS.guestCreatedAt, String(identity.createdAt))
  memoryIdentity = identity
  return identity
}

/** 仅供未来「游客账号合并」流程使用；第一阶段没有任何 UI 调用它。 */
export function clearGuestIdentity(): void {
  remove(STORAGE_KEYS.guestId)
  remove(STORAGE_KEYS.guestCreatedAt)
  memoryIdentity = null
}

/** 判断当前浏览器是否已有持久化游客身份（不触发创建新身份）。 */
export function hasStoredGuestIdentity(): boolean {
  const stored = read(STORAGE_KEYS.guestId)
  return isUuid(stored) || memoryIdentity !== null
}
