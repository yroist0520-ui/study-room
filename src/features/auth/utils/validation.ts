/**
 * 邮箱与密码的本地校验。
 *
 * 这里的校验只是为了给出即时反馈，不能替代服务端校验；
 * 真正的账号安全由 Supabase 与数据库 RLS 保证。
 */

/** 邮箱格式校验。 */
export function isValidEmail(email: string): boolean {
  const trimmed = email.trim()
  if (!trimmed) return false
  // 保守但实用的规则：本地部分 + @ + 域名，且域名至少有一个点。
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
}

/** 密码强度等级。 */
export type PasswordStrength = 'weak' | 'fair' | 'strong'

export interface PasswordAssessment {
  strength: PasswordStrength
  /** 0-4 的强度分值 */
  score: number
  /** 具体不足之处 */
  issues: string[]
}

/**
 * 评估密码强度。
 * 长度是主要因素，同时检查常见弱模式。
 */
export function assessPassword(password: string): PasswordAssessment {
  const issues: string[] = []
  let score = 0

  if (password.length >= 8) score += 1
  else issues.push('至少 8 个字符')

  if (password.length >= 12) score += 1
  else if (password.length >= 8) issues.push('12 个字符以上更安全')

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1
  else issues.push('包含大小写字母')

  if (/\d/.test(password)) score += 1
  else issues.push('包含数字')

  if (/[^A-Za-z0-9]/.test(password)) score += 1
  else issues.push('包含符号')

  // 常见弱密码直接判为弱。
  const lowered = password.toLowerCase()
  if (['12345678', 'password', 'abc12345', '11111111', 'qwertyui'].includes(lowered)) {
    score = 0
    issues.length = 0
    issues.push('这是常见的弱密码，请换一个')
  }

  const strength: PasswordStrength = score <= 1 ? 'weak' : score <= 3 ? 'fair' : 'strong'
  return { strength, score, issues }
}

/** 强度对应的中文说明。 */
export const PASSWORD_STRENGTH_LABEL: Record<PasswordStrength, string> = {
  weak: '偏弱',
  fair: '一般',
  strong: '较强',
}
