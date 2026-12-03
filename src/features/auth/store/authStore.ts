import type { Session, User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { getSupabaseClient, hasSupabaseClient } from '@/features/auth/services/supabaseClient'
import { resolveAccountScope } from '@/services/storage/account-scope'
import { useUserStore } from '@/stores/userStore'

/**
 * 账号状态管理。
 *
 * 关键点：
 * - 监听器只注册一次（模块级单例），组件重渲染不会重复注册。
 * - 退出登录前会取消监听，避免旧会话的异步回调污染新账号状态。
 * - 登录状态未初始化完成前 isLoading 为 true，此时不得做重定向判断。
 */

export interface AuthUserProfile {
  displayName: string | null
  avatarUrl: string | null
}

interface AuthState {
  user: User | null
  session: Session | null
  isAuthenticated: boolean
  /** 会话是否已完成初始化。false 期间不能依据登录态做跳转。 */
  isLoading: boolean
  authError: string | null
  /** 邮箱是否已验证 */
  isEmailVerified: boolean
  initialize: () => Promise<void>
  setSession: (session: Session | null) => void
  setError: (message: string | null) => void
  clearError: () => void
  signOut: () => Promise<void>
}

let authSubscription: { unsubscribe: () => void } | null = null
/** 标记当前会话所属的账号，退出时用它来拒绝迟到的异步回调。 */
let currentSessionUserId: string | null = null

/** 把 Supabase 的错误对象转换成可展示的中文提示。 */
export function translateAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '')
  const lowered = raw.toLowerCase()

  if (lowered.includes('invalid login credentials')) return '邮箱或密码不正确'
  if (lowered.includes('email not confirmed')) return '邮箱尚未验证，请先查收验证邮件'
  if (lowered.includes('user already registered')) return '该邮箱已注册，请直接登录'
  if (lowered.includes('password should be at least')) return '密码长度不足'
  if (lowered.includes('rate limit') || lowered.includes('too many')) return '操作过于频繁，请稍后再试'
  if (lowered.includes('failed to fetch') || lowered.includes('network')) return '网络连接失败，请检查网络后重试'
  if (lowered.includes('email address') && lowered.includes('invalid')) return '邮箱格式不正确'
  if (lowered.includes('unable to validate email')) return '邮箱格式不正确'
  if (lowered.includes('same email')) return '该邮箱已注册，请直接登录'
  if (!raw) return '操作失败，请稍后再试'
  return raw
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  isAuthenticated: false,
  isLoading: true,
  authError: null,
  isEmailVerified: false,

  initialize: async () => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      // 未配置 Supabase：保持游客模式，不伪造登录状态。
      set({ isLoading: false, user: null, session: null, isAuthenticated: false })
      return
    }

    // 监听器只注册一次。
    if (!authSubscription) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        // 迟到的异步回调可能来自已退出的账号，必须丢弃。
        const incomingUserId = session?.user?.id ?? null
        if (currentSessionUserId && incomingUserId && incomingUserId !== currentSessionUserId) {
          return
        }
        currentSessionUserId = incomingUserId
        applySession(set, session)
      })
      authSubscription = data.subscription
    }

    try {
      // 刷新页面后恢复登录状态。
      const { data: sessionData, error } = await supabase.auth.getSession()
      if (error) {
        set({ authError: translateAuthError(error) })
      }
      const session = sessionData.session ?? null
      currentSessionUserId = session?.user?.id ?? null
      applySession(set, session)
    } catch (error) {
      set({ authError: translateAuthError(error) })
    } finally {
      set({ isLoading: false })
    }
  },

  setSession: (session) => {
    currentSessionUserId = session?.user?.id ?? null
    applySession(set, session)
  },

  setError: (message) => set({ authError: message }),
  clearError: () => set({ authError: null }),

  signOut: async () => {
    const supabase = getSupabaseClient()
    // 先解除当前账号标识，迟到的回调会被丢弃。
    currentSessionUserId = null
    try {
      if (supabase) {
        await supabase.auth.signOut()
      }
    } catch (error) {
      set({ authError: translateAuthError(error) })
    } finally {
      set({ user: null, session: null, isAuthenticated: false, isEmailVerified: false })
      // 退出后回到游客模式，但不清除任何本地学习数据。
      // 作用域也必须切回设备游客作用域，否则下一个登录的账号会继续读写上一个账号的数据。
      const userStore = useUserStore.getState()
      userStore.setScope(userStore.deviceGuestId)
      userStore.setProfile(null)
    }
  },
}))

/** 把会话写入 store，并同步资料与数据作用域到 userStore。 */
function applySession(
  set: (partial: Partial<AuthState>) => void,
  session: Session | null,
): void {
  const user = session?.user ?? null
  set({
    user,
    session,
    isAuthenticated: Boolean(user),
    isEmailVerified: Boolean(user?.email_confirmed_at),
  })

  const userStore = useUserStore.getState()
  if (user) {
    // 登录：为该账号解析本设备上的数据作用域。
    // 首个账号认领设备游客作用域（游客数据随之迁移）；
    // 之后的账号获得独立作用域，与其它账号的本地数据完全隔离。
    const deviceGuestId = userStore.deviceGuestId || userStore.scopeId
    const scopeId = resolveAccountScope(user.id, deviceGuestId)
    userStore.setScope(scopeId)
  } else {
    // 退出：回到设备游客作用域，本地数据一律保留，不做删除。
    userStore.setScope(userStore.deviceGuestId)
  }

  useUserStore.getState().setProfile(
    user
      ? {
          displayName:
            (user.user_metadata?.display_name as string | undefined) ??
            (user.user_metadata?.name as string | undefined) ??
            user.email?.split('@')[0] ??
            '学习者',
          avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
        }
      : null,
  )
}

/** 供测试与调试使用：解除监听器。生产代码不应调用。 */
export function __resetAuthListenerForTests(): void {
  authSubscription?.unsubscribe()
  authSubscription = null
  currentSessionUserId = null
}

/** 是否具备账号能力（已配置 Supabase）。 */
export function isAccountAvailable(): boolean {
  return hasSupabaseClient()
}
