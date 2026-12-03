import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '../services/authService'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { isValidEmail } from '../utils/validation'
import { AuthField, AuthNotice, AuthShell } from '../components/AuthField'

/** 忘记密码页：请求密码重置邮件。 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const configured = isSupabaseConfigured()

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSent(false)

    if (!isValidEmail(email)) {
      setError('请输入有效的邮箱地址')
      return
    }

    setSubmitting(true)
    const result = await requestPasswordReset(email)
    setSubmitting(false)

    if (!result.ok) {
      setError(result.message)
      return
    }
    setSent(true)
  }

  return (
    <AuthShell
      eyebrow="Account"
      title="Reset your password."
      subtitle="We will send a link to your inbox."
      footer={
        <Link to="/login" className="underline underline-offset-2 hover:text-ink">
          返回登录
        </Link>
      }
    >
      <p className="font-cn-serif text-sm leading-6 text-muted">
        输入注册时使用的邮箱，我们会发送一条重置链接。点击链接后即可设置新密码。
      </p>

      {!configured && (
        <div className="mt-5">
          <AuthNotice tone="info">尚未配置云端服务，暂时无法发送重置邮件。</AuthNotice>
        </div>
      )}

      {error && (
        <div className="mt-5">
          <AuthNotice tone="error">{error}</AuthNotice>
        </div>
      )}
      {sent && (
        <div className="mt-5">
          <AuthNotice tone="success">
            重置链接已发送到 {email}，请查收邮件。如果几分钟内没有收到，请检查垃圾邮件。
          </AuthNotice>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <AuthField
          id="forgot-email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          disabled={!configured || submitting}
        />
        <button
          type="submit"
          disabled={!configured || submitting}
          className="min-h-[48px] w-full border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:bg-transparent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
    </AuthShell>
  )
}
