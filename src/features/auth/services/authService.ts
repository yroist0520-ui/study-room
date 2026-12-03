import type { User } from '@supabase/supabase-js'
import { getSupabaseClient } from './supabaseClient'
import { translateAuthError } from '../store/authStore'

/**
 * 账号操作服务。
 *
 * 所有函数在未配置 Supabase 时都返回明确的中文错误，
 * 绝不伪造成功状态。密码只在此处以明文传给 Supabase SDK，
 * 不会写入任何本地存储、日志或数据库。
 */

export interface AuthResult {
  ok: boolean
  message: string
  user?: User | null
  /** 注册后需要邮箱验证时为 true */
  requiresEmailVerification?: boolean
  /** 重置密码邮件已发送 */
  emailSent?: boolean
}

const NOT_CONFIGURED =
  '尚未配置云端服务，无法使用账号功能。你仍然可以继续以游客身份使用全部功能。'

function fail(message: string): AuthResult {
  return { ok: false, message }
}

/** 注册。Supabase 若开启邮箱验证，会话为空，需要用户去邮箱确认。 */
export async function signUp(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return fail(NOT_CONFIGURED)

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // 邮箱验证链接与密码重置链接都回到 /auth/callback。
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) return fail(translateAuthError(error))

    // session 为空说明需要邮箱验证；不为空说明项目关闭了邮箱确认。
    const needsVerification = !data.session
    return {
      ok: true,
      message: needsVerification
        ? '注册成功，请前往邮箱完成验证后再登录。'
        : '注册成功，已自动为你登录。',
      user: data.user ?? null,
      requiresEmailVerification: needsVerification,
    }
  } catch (error) {
    return fail(translateAuthError(error))
  }
}

/** 邮箱密码登录。 */
export async function signIn(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return fail(NOT_CONFIGURED)

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return fail(translateAuthError(error))
    return { ok: true, message: '登录成功', user: data.user ?? null }
  } catch (error) {
    return fail(translateAuthError(error))
  }
}

/** 发送密码重置邮件。 */
export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return fail(NOT_CONFIGURED)

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    })
    if (error) return fail(translateAuthError(error))
    return { ok: true, message: '重置链接已发送到邮箱，请查收。', emailSent: true }
  } catch (error) {
    return fail(translateAuthError(error))
  }
}

/** 更新当前用户的密码。用于密码重置回调后设置新密码。 */
export async function updatePassword(newPassword: string): Promise<AuthResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return fail(NOT_CONFIGURED)

  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) return fail(translateAuthError(error))
    return { ok: true, message: '密码已更新，请使用新密码登录。' }
  } catch (error) {
    return fail(translateAuthError(error))
  }
}

/**
 * 用 URL 回传的 code 换取会话。
 * 邮箱验证与密码重置都会把用户导向 /auth/callback?code=...。
 */
export async function exchangeCodeForSession(code: string): Promise<AuthResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return fail(NOT_CONFIGURED)

  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) return fail(translateAuthError(error))
    return { ok: true, message: '验证成功', user: data.user ?? null }
  } catch (error) {
    return fail(translateAuthError(error))
  }
}

/**
 * 检查是否存在可恢复的密码重置会话。
 * Supabase 会把重置 token 放在 URL 的 hash 中，由 SDK 自动解析。
 */
export async function hasRecoverySession(): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  try {
    const { data } = await supabase.auth.getSession()
    return Boolean(data.session)
  } catch {
    return false
  }
}

/** 重新发送验证邮件。 */
export async function resendVerificationEmail(email: string): Promise<AuthResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return fail(NOT_CONFIGURED)
  try {
    const { error } = await supabase.auth.resend({ type: 'signup', email })
    if (error) return fail(translateAuthError(error))
    return { ok: true, message: '验证邮件已重新发送，请查收。', emailSent: true }
  } catch (error) {
    return fail(translateAuthError(error))
  }
}
