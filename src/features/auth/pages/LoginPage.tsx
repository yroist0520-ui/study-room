import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signIn } from '../services/authService'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { useAuthStore } from '../store/authStore'
import { isValidEmail } from '../utils/validation'
import { AuthField, AuthNotice, AuthShell } from '../components/AuthField'

/** 登录页：邮箱密码登录，含忘记密码与游客继续入口。 */
export function LoginPage() {
  const navigate = useNavigate()
  const authError = useAuthStore((state) => state.authError)
  const clearError = useAuthStore((state) => state.clearError)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})

  const configured = isSupabaseConfigured()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    clearError()
    setFieldErrors({})

    if (!isValidEmail(email)) {
      setFieldErrors({ email: '请输入有效的邮箱地址' })
      return
    }
    if (!password) {
      setFieldErrors({ password: '请输入密码' })
      return
    }

    setSubmitting(true)
    const result = await signIn(email, password)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message)
      return
    }
    // 登录成功后回到个人中心，由它展示同步状态。
    navigate('/profile')
  }

  return (
    <AuthShell
      eyebrow="Account"
      title="Sign in to your space."
      subtitle="Keep your focus, wherever you go."
      footer={
        <>
          还没有账号？
          <Link to="/register" className="ml-1 underline underline-offset-2 hover:text-ink">
            注册一个
          </Link>
        </>
      }
    >
      <p className="font-cn-serif text-sm leading-6 text-muted">登录账号，在不同设备之间继续你的专注。</p>

      {!configured && (
        <div className="mt-5">
          <AuthNotice tone="info">
            尚未配置云端服务，账号功能暂不可用。你可以继续以游客身份使用全部功能，
            本地数据不会受影响。
          </AuthNotice>
        </div>
      )}

      {error && (
        <div className="mt-5">
          <AuthNotice tone="error">{error}</AuthNotice>
        </div>
      )}
      {authError && !error && (
        <div className="mt-5">
          <AuthNotice tone="error">{authError}</AuthNotice>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <AuthField
          id="login-email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          error={fieldErrors.email}
          disabled={!configured || submitting}
        />
        <AuthField
          id="login-password"
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="••••••••"
          autoComplete="current-password"
          error={fieldErrors.password}
          disabled={!configured || submitting}
        />

        <button
          type="submit"
          disabled={!configured || submitting}
          className="min-h-[48px] w-full border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:bg-transparent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <Link to="/forgot-password" className="text-muted underline underline-offset-2 hover:text-ink">
          忘记密码？
        </Link>
        <Link to="/" className="text-muted underline underline-offset-2 hover:text-ink">
          以游客身份继续
        </Link>
      </div>
    </AuthShell>
  )
}
