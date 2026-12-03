import type { ReactNode } from 'react'

/**
 * 账号页面的输入字段。
 * 沿用项目既有的极简排版：暖白背景、细边框、无圆角阴影。
 */

interface AuthFieldProps {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  required?: boolean
  error?: string | null
  hint?: string | null
  disabled?: boolean
}

/** 输入框的外层，包含标签、错误与提示。 */
export function AuthField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  required,
  error,
  hint,
  disabled,
}: AuthFieldProps) {
  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-[10px] uppercase tracking-[0.22em] text-muted">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`mt-2 min-h-[48px] w-full border bg-card px-3 text-sm text-ink transition-colors placeholder:text-muted/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted ${
          error ? 'border-red-400' : 'border-line'
        }`}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

interface AuthShellProps {
  eyebrow: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}

/** 账号页面的统一外壳：英文衬线标题 + 中文说明 + 表单卡片。 */
export function AuthShell({ eyebrow, title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="mx-auto w-full max-w-md py-4">
      <p className="text-[10px] uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
      <h1 className="mt-3 font-editorial text-4xl leading-tight text-ink sm:text-5xl">{title}</h1>
      <p className="mt-3 font-editorial text-lg italic text-ink/75">{subtitle}</p>

      <div className="mt-8 border border-line bg-card p-6 sm:p-8">{children}</div>

      {footer && <div className="mt-6 text-center text-xs text-muted">{footer}</div>}
    </div>
  )
}

/** 页面内的状态提示条。 */
export function AuthNotice({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info'
  children: ReactNode
}) {
  const toneClass =
    tone === 'error'
      ? 'border-red-200 bg-red-50 text-red-800'
      : tone === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
        : 'border-line bg-surface text-muted'
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`border p-3 text-xs leading-5 ${toneClass}`}>
      {children}
    </div>
  )
}
