import { STORAGE_KEYS } from './keys'

/** 轻量 UI 配置读写；失败时静默回退到默认值。 */
export function readUiPreference<T extends boolean | number | string>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEYS.ui}:${key}`)
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed === typeof fallback) return parsed as T
    return fallback
  } catch {
    return fallback
  }
}

export function writeUiPreference<T extends boolean | number | string>(key: string, value: T): void {
  try {
    window.localStorage.setItem(`${STORAGE_KEYS.ui}:${key}`, JSON.stringify(value))
  } catch {
    // 忽略：UI 配置不是关键数据
  }
}
