/**
 * 构建期注入的版本信息。
 *
 * 由 vite.config.ts 的 `define` 提供；非构建环境（如单元测试）回退为 unknown。
 */
declare const __APP_VERSION__: string
declare const __BUILD_COMMIT__: string
declare const __BUILD_BRANCH__: string
declare const __BUILD_TIME__: string

export interface BuildInfo {
  version: string
  commit: string
  branch: string
  /** 构建时间 ISO 字符串 */
  builtAt: string
}

/** 读取当前构建信息。 */
export function getBuildInfo(): BuildInfo {
  return {
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'unknown',
    commit: typeof __BUILD_COMMIT__ === 'string' ? __BUILD_COMMIT__ : 'unknown',
    branch: typeof __BUILD_BRANCH__ === 'string' ? __BUILD_BRANCH__ : 'unknown',
    builtAt: typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : 'unknown',
  }
}

/** 格式化构建时间为本地可读文本。 */
export function formatBuildTime(iso: string): string {
  if (!iso || iso === 'unknown') return '未知'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '未知'
  return date.toLocaleString('zh-CN', { hour12: false })
}
