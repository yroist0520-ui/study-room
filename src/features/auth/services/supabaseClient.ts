import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase 客户端统一封装。
 *
 * 关键约束：
 * - 只使用 anon / public key。Service Role Key 与数据库密码绝不能进入前端。
 * - 未配置环境变量时返回 null，应用继续以游客模式运行，不伪造连接成功状态。
 * - 客户端只创建一次，避免重复注册 Auth Listener。
 */

/** 环境变量读取。Vite 只暴露 VITE_ 前缀的变量。 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

/** 是否配置了足够的 Supabase 环境变量。 */
export function isSupabaseConfigured(): boolean {
  return supabaseUrl.length > 0 && supabaseAnonKey.length > 0
}

/**
 * 安全校验：拒绝明显是 Service Role Key 的取值。
 * Service Role Key 拥有绕过 RLS 的权限，一旦进入前端即可读取他人数据。
 */
function looksLikeServiceRoleKey(key: string): boolean {
  return key.startsWith('sb_secret_') || key.toLowerCase().includes('service_role')
}

let client: SupabaseClient | null = null
let initializationError: string | null = null

/** 创建（或复用）Supabase 客户端。未配置时返回 null。 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  if (initializationError) return null
  if (client) return client

  try {
    if (looksLikeServiceRoleKey(supabaseAnonKey)) {
      initializationError =
        '检测到疑似 Service Role Key。出于安全考虑已拒绝初始化前端客户端，请改用 anon / public key。'
      return null
    }

    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // 会话持久化到 localStorage，刷新页面后可恢复登录状态。
        persistSession: true,
        autoRefreshToken: true,
        // 使用 PKCE 流程；邮箱回调链接由 /auth/callback 处理。
        flowType: 'pkce',
        detectSessionInUrl: true,
      },
      global: {
        headers: {
          'x-application-name': 'study-room',
        },
      },
    })
    return client
  } catch (error) {
    initializationError = error instanceof Error ? error.message : 'Supabase 客户端初始化失败'
    return null
  }
}

/** 初始化失败时的原因；正常情况为 null。 */
export function getSupabaseInitializationError(): string | null {
  return initializationError
}

/** 是否存在可用的 Supabase 客户端。 */
export function hasSupabaseClient(): boolean {
  return getSupabaseClient() !== null
}

/**
 * 连接状态检测。
 * 真实发起一次轻量请求，结果反映网络与凭据的真实状态，不做任何假设。
 */
export type SupabaseConnectionStatus = 'unconfigured' | 'checking' | 'connected' | 'error'

export interface SupabaseConnectionResult {
  status: SupabaseConnectionStatus
  message: string
}

export async function checkSupabaseConnection(): Promise<SupabaseConnectionResult> {
  const supabase = getSupabaseClient()
  if (!supabase) {
    const reason = initializationError ?? '未配置 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY'
    return { status: 'unconfigured', message: reason }
  }

  try {
    const { error } = await supabase.from('profiles').select('id').limit(1)
    if (error) {
      // 表不存在或权限不足都属于「已连通但不可用」，如实回报。
      return { status: 'error', message: `已连接但查询失败：${error.message}` }
    }
    return { status: 'connected', message: '云端连接正常' }
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误'
    return { status: 'error', message: `无法连接云端：${message}` }
  }
}
