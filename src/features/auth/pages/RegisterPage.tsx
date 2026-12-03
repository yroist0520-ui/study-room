import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signUp } from '../services/authService'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { useAuthStore } from '../store/authStore'
import {
  PASSWORD_STRENGTH_LABEL,
  assessPassword,
  isValidEmail,
} from '../utils/validation'
import { AuthField, AuthNotice, AuthShell } from '../components/AuthField'

/** 注册页：邮箱 + 密码 + 确认密码，含强度提示与一致性校验。 */
export function RegisterPage() {
  const navigate = useNavigate()
  const clearError = useAuthStore((state) => state.clearError)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string
    password?: string
    confirmPassword?: string
  }>({})

  const configured = isSupabaseConfigured()
  const assessment = useMemo(() => assessPassword(password), [password])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    clearError()
    setFieldErrors({})

    const errors: typeof fieldErrors = {}

    if (!isValidEmail(email)) errors.email = '请输入有效的邮箱地址'
    if (password.length < 8) errors.password = '密码至少需要 8 个字符'
    if (password !== confirmPassword) errors.confirmPassword = '两次输入的密码不一致'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setSubmitting(true)
    const result = await signUp(email, password)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message)
      return
    }

    if (result.requiresEmailVerification) {
      // 需要邮箱验证：明确提示用户去邮箱点击确认链接。
      setSuccess('注册成功。请前往邮箱完成验证后再登录，我们已经发出了验证邮件。')
      return
    }

    navigate('/profile')
  }

  const strengthBar = [
    { key: 'weak', width: 'w-1/3', color: 'bg-red-400' },
    { key: 'fair', width: 'w-2/3', color: 'bg-amber-400' },
    { key: 'strong', width: 'w-full', color: 'bg-emerald-500' },
  ].find((item) => item.key === assessment.strength)

  return (
    <AuthShell
      eyebrow="Account"
      title="Create your space."
      subtitle="A quieter place to keep your records."
      footer={
        <>
          已经有账号？
          <Link to="/login" className="ml-1 underline underline-offset-2 hover:text-ink">
            去登录
          </Link>
        </>
      }
    >
      <p className="font-cn-serif text-sm leading-6 text-muted">
        注册后，你的学习记录会保留在这台设备上，并可以在其他设备登录同一账号后继续。
      </p>

      {!configured && (
        <div className="mt-5">
          <AuthNotice tone="info">
            尚未配置云端服务，账号功能暂不可用。你仍然可以继续以游客身份使用全部功能。
          </AuthNotice>
        </div>
      )}

      {error && (
        <div className="mt-5">
          <AuthNotice tone="error">{error}</AuthNotice>
        </div>
      )}
      {success && (
        <div className="mt-5">
          <AuthNotice tone="success">{success}</AuthNotice>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <AuthField
          id="register-email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          error={fieldErrors.email}
          disabled={!configured || submitting}
        />

        <div>
          <AuthField
            id="register-password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="至少 8 个字符"
            autoComplete="new-password"
            error={fieldErrors.password}
            disabled={!configured || submitting}
          />
          {password && (
            <div className="mt-2">
              <div className="h-1 w-full bg-surface">
                <div className={`h-1 ${strengthBar?.color ?? 'bg-surface'}`} style={{ width: '100%' }} />
              </div>
              <p className="mt-1.5 text-xs text-muted">
                密码强度：{PASSWORD_STRENGTH_LABEL[assessment.strength]}
                {assessment.issues.length > 0 && ` · 建议${assessment.issues.slice(0, 2).join('、')}`}
              </p>
            </div>
          )}
        </div>

        <AuthField
          id="register-confirm"
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="再次输入密码"
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          disabled={!configured || submitting}
        />

        <button
          type="submit"
          disabled={!configured || submitting}
          className="min-h-[48px] w-full border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:bg-transparent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? 'Creating…' : 'Create account'}
        </button>
      </form>

      <p className="mt-5 text-xs leading-5 text-muted">
        密码只会被加密后保存在服务端，本应用不会在浏览器里保存明文密码。
      </p>
    </AuthShell>
  )
}
