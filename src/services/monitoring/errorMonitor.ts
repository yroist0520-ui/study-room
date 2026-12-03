/**
 * 前端错误监测。
 *
 * ## 目标
 *
 * 在没有第三方日志服务的前提下，让线上问题**可排查**：
 * - 运行时异常与未处理的 Promise 拒绝会打印到浏览器控制台；
 * - 同时写入 `sessionStorage`，刷新后仍可在控制台查看最近若干条；
 * - 每条记录都带版本号与时间戳，便于和部署版本对应。
 *
 * ## 隐私红线（不可放宽）
 *
 * - **不记录密码、Token、Cookie、Authorization 头或任何密钥**。
 * - **不上传摄像头画面**：本模块从不接触 MediaStream，也不会读取任何媒体数据。
 * - **不采集不必要的个人信息**：不记录用户输入的表单内容、不记录
 *   任务标题、账号邮箱、笔记正文等业务数据。
 * - 记录的 URL 只保留 `pathname`，**丢弃 query 与 hash** ——
 *   因为密码重置回调等场景会把令牌放在 query 里。
 *
 * 若将来接入第三方日志服务，本模块的 `sanitize*` 系列函数是唯一的出口，
 * 必须先经过它们，不允许直接把原始错误对象发出去。
 */

/** 单条错误记录的形状。 */
export interface ErrorRecord {
  /** 错误类型：runtime | unhandledrejection | resource */
  type: 'runtime' | 'unhandledrejection' | 'resource'
  /** 错误消息（已脱敏） */
  message: string
  /** 错误堆栈的前几帧 */
  stack: string | null
  /** 发生位置：只保留 pathname */
  path: string
  /** 应用版本 */
  version: string
  /** 提交号 */
  commit: string
  /** 发生时间 ISO 字符串 */
  time: string
  /** 浏览器与系统信息（不含任何用户标识） */
  userAgent: string
}

/** 构建期注入的版本信息，由 vite.config.ts 的 define 提供。 */
declare const __APP_VERSION__: string
declare const __BUILD_COMMIT__: string

/** 最多保留的记录条数，避免 sessionStorage 被撑爆。 */
const MAX_RECORDS = 30

/** 存储键。 */
const STORAGE_KEY = 'study-room:error-log'

/** 正则：匹配可能包含密钥的片段。 */
const SENSITIVE_PATTERNS: RegExp[] = [
  // JWT / Bearer token
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g,
  // Supabase / 常见 API key 前缀
  /\b(?:sbp|sb|sk|pk)_[A-Za-z0-9_-]{8,}/g,
  // URL 中的敏感 query 参数
  /([?&](?:access_token|refresh_token|token|code|api_key|apikey|password|secret)=)[^&\s]+/gi,
  // key=value 形式的敏感字段
  /\b(?:password|passwd|secret|token|api[_-]?key|authorization)\s*[:=]\s*["']?([^\s"',;}]+)/gi,
]

/**
 * 脱敏：移除任何可能包含密钥的片段。
 * 替换为 `[redacted]`，保留结构但不留原文。
 */
export function sanitizeText(input: string): string {
  if (!input) return ''
  let output = input
  for (const pattern of SENSITIVE_PATTERNS) {
    output = output.replace(pattern, (_match, ...args) => {
      // query 参数形式（?&key=value）保留参数名，只替换值；
      // 其它形式整体替换，避免残留原文。
      const prefix = args[0]
      if (typeof prefix === 'string' && /^[?&]/.test(prefix)) return `${prefix}[redacted]`
      return '[redacted]'
    })
  }
  // 截断，避免超长内容占用存储
  return output.length > 500 ? `${output.slice(0, 500)}…` : output
}

/** 只保留 pathname，丢弃 query 与 hash（其中可能含重置令牌）。 */
export function sanitizeUrl(url: string): string {
  try {
    const parsed = new URL(url, typeof window !== 'undefined' ? window.location.href : 'https://localhost')
    return parsed.pathname
  } catch {
    return '(unknown)'
  }
}

/** 取堆栈的前 N 帧。 */
function trimStack(stack: string | undefined | null): string | null {
  if (!stack) return null
  const lines = stack.split('\n').slice(0, 6).join('\n')
  return sanitizeText(lines)
}

/** 提取错误消息。 */
function extractMessage(error: unknown): string {
  if (error instanceof Error) return sanitizeText(error.message)
  if (typeof error === 'string') return sanitizeText(error)
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>
    if (typeof record.message === 'string') return sanitizeText(record.message)
    try {
      return sanitizeText(JSON.stringify(error).slice(0, 300))
    } catch {
      return '[unserializable error]'
    }
  }
  return sanitizeText(String(error))
}

/** 构造一条错误记录。 */
function buildRecord(type: ErrorRecord['type'], error: unknown): ErrorRecord {
  return {
    type,
    message: extractMessage(error),
    stack: trimStack(error instanceof Error ? error.stack : undefined),
    path: sanitizeUrl(typeof window !== 'undefined' ? window.location.href : ''),
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'unknown',
    commit: typeof __BUILD_COMMIT__ === 'string' ? __BUILD_COMMIT__ : 'unknown',
    time: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
  }
}

/** 读取已记录的错误。 */
export function readErrorRecords(): ErrorRecord[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ErrorRecord[]) : []
  } catch {
    return []
  }
}

/** 写入错误记录（保留最近 MAX_RECORDS 条）。 */
function persistRecord(record: ErrorRecord): void {
  try {
    const records = readErrorRecords()
    records.push(record)
    const trimmed = records.slice(-MAX_RECORDS)
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  } catch {
    // 隐私模式或存储已满时忽略：记录失败不应影响主流程。
  }
}

/**
 * 处理一条错误：打印到控制台并持久化。
 *
 * 控制台输出使用 group + 多个参数，方便在 DevTools 里展开查看，
 * 同时也便于部署平台的日志采集器抓取。
 */
export function reportError(type: ErrorRecord['type'], error: unknown): void {
  const record = buildRecord(type, error)

  const prefix =
    type === 'unhandledrejection'
      ? '[Study Room] 未处理的 Promise 拒绝'
      : type === 'resource'
        ? '[Study Room] 资源加载失败'
        : '[Study Room] 运行时异常'

  // 控制台输出：带版本号，便于和部署批次对应。
  console.error(prefix, record.message, {
    version: record.version,
    commit: record.commit,
    path: record.path,
    time: record.time,
    stack: record.stack,
  })

  persistRecord(record)
}

/**
 * 安装全局错误监听。
 *
 * - `error`：同步异常与资源加载失败（capture 阶段）。
 * - `unhandledrejection`：未被 catch 的 Promise 拒绝。
 *
 * 返回清理函数，便于测试或热更新时卸载。
 */
export function installErrorMonitoring(): () => void {
  if (typeof window === 'undefined') return () => {}

  const onError = (event: ErrorEvent) => {
    // 资源加载失败（<img> / <script> 等）没有真正的 Error 对象，
    // message 为空、target 非空，这里单独标记来源类型。
    const target = event.target as EventTarget | null
    const isResource = !event.message && Boolean(target && target !== window)
    if (isResource) {
      const url = (target as { src?: string; href?: string } | null)?.src ?? ''
      reportError('resource', { message: `资源加载失败：${sanitizeUrl(url)}` })
      return
    }
    reportError('runtime', event.error ?? event.message)
  }

  const onRejection = (event: PromiseRejectionEvent) => {
    reportError('unhandledrejection', event.reason)
  }

  window.addEventListener('error', onError, true)
  window.addEventListener('unhandledrejection', onRejection)

  return () => {
    window.removeEventListener('error', onError, true)
    window.removeEventListener('unhandledrejection', onRejection)
  }
}

/** 清空已记录的错误（测试与「清除诊断信息」使用）。 */
export function clearErrorRecords(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // 忽略
  }
}
