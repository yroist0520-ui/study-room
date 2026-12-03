import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { exchangeCodeForSession, updatePassword } from '../services/authService'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { useAuthStore } from '../store/authStore'
import { assessPassword } from '../utils/validation'
import { AuthField, AuthNotice, AuthShell } from '../components/AuthField'

/**
 * 认证回调页。
 *
 * 处理两类链接：
 * - 邮箱验证链接：带 code 参数，换取会话后回到个人中心。
 * - 密码重置链接：带 code 参数换取会话后，引导用户设置新密码。
 */
export function AuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)

  const [status, setStatus] = useState<'checking' | 'verified' | 'reset' | 'failed'>('checking')
  const [message, setMessage] = useState<string | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const configured = isSupabaseConfigured()

  useEffect(() => {
    if (!configured) {
      setStatus('failed')
      setMessage('尚未配置云端服务，无法完成验证。')
      return
    }

    const code = searchParams.get('code')
    // 错误描述（例如链接过期）优先展示。
    const description = searchParams.get('error_description') ?? searchParams.get('error')

    if (description) {
      setStatus('failed')
      setMessage(description)
      return
    }

    if (!code) {
      setStatus('failed')
      setMessage('链接无效或已过期，请重新发起操作。')
      return
    }

    let cancelled = false
    void exchangeCodeForSession(code).then((result) => {
      if (cancelled) return
      if (!result.ok) {
        setStatus('failed')
        setMessage(result.message)
        return
      }
      // 密码重置链接带有 type=recovery 标记。
      const type = searchParams.get('type')
      if (type === 'recovery') {
        setStatus('reset')
      } else {
        setStatus('verified')
      }
    })

    return () => {
      cancelled = true
    }
  }, [configured, searchParams])

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordError(null)

    if (newPassword.length < 8) {
      setPasswordError('密码至少需要 8 个字符')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('两次输入的密码不一致')
      return
    }
    if (assessPassword(newPassword).strength === 'weak') {
      setPasswordError('密码强度偏弱，请加入大小写字母、数字或符号')
      return
    }

    setSubmitting(true)
    const result = await updatePassword(newPassword)
    setSubmitting(false)

    if (!result.ok) {
      setPasswordError(result.message)
      return
    }
    setDone(true)
  }

  if (status === 'checking') {
    return (
      <AuthShell eyebrow="Account" title="Verifying…" subtitle="One moment.">
        <p className="text-sm text-muted">正在验证链接，请稍候。</p>
      </AuthShell>
    )
  }

  if (status === 'failed') {
    return (
      <AuthShell eyebrow="Account" title="Link unavailable." subtitle="We could not verify this link.">
        <AuthNotice tone="error">{message}</AuthNotice>
        <div className="mt-6 flex flex-wrap gap-4 text-xs">
          <Link to="/login" className="underline underline-offset-2 hover:text-ink">
            返回登录
          </Link>
          <Link to="/forgot-password" className="underline underline-offset-2 hover:text-ink">
            重新发送重置链接
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (status === 'verified') {
    return (
      <AuthShell eyebrow="Account" title="You're verified." subtitle="Welcome back.">
        <AuthNotice tone="success">邮箱验证已完成，账号已就绪。</AuthNotice>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="mt-6 min-h-[48px] w-full border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:bg-transparent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Continue
        </button>
      </AuthShell>
    )
  }

  // 密码重置流程
  return (
    <AuthShell
      eyebrow="Account"
      title="Set a new password."
      subtitle="Choose something you will remember."
      footer={
        <Link to="/login" className="underline underline-offset-2 hover:text-ink">
          返回登录
        </Link>
      }
    >
      {done ? (
        <AuthNotice tone="success">
          密码已更新。请使用新密码登录。
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-3 block underline underline-offset-2"
          >
            去登录
          </button>
        </AuthNotice>
      ) : (
        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          <AuthField
            id="new-password"
            label="New password"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="至少 8 个字符"
            autoComplete="new-password"
            disabled={submitting}
          />
          <AuthField
            id="confirm-new-password"
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="再次输入新密码"
            autoComplete="new-password"
            error={passwordError}
            disabled={submitting}
          />
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:bg-transparent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? 'Saving…' : 'Save new password'}
          </button>
          {isAuthenticated && (
            <p className="text-xs text-muted">当前已登录，重置完成后需要用新密码重新登录。</p>
          )}
        </form>
      )}
    </AuthShell>
  )
}
