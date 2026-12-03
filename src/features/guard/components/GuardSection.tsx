import type { ReactNode } from 'react'

interface GuardSectionProps {
  title: string
  description?: string
  children: ReactNode
}

/** 统一的分区容器：暖白底、炭黑字、细线分隔，保持 STUDY ROOM 的克制视觉。 */
export function GuardSection({ title, description, children }: GuardSectionProps) {
  return (
    <section className="border-t border-line pt-6">
      <h2 className="font-editorial text-2xl leading-none text-ink">{title}</h2>
      {description && <p className="mt-2 text-xs leading-5 text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

interface GuardSwitchProps {
  label: string
  description?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

/** 开关控件：原生 checkbox 保证键盘可访问，不做自定义动画组件。 */
export function GuardSwitch({ label, description, checked, disabled, onChange }: GuardSwitchProps) {
  return (
    <label
      className={`flex min-h-[44px] cursor-pointer items-start justify-between gap-4 py-3 ${
        disabled ? 'cursor-not-allowed opacity-50' : ''
      }`}
    >
      <span className="min-w-0">
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="mt-1 block text-xs leading-5 text-muted">{description}</span>}
      </span>
      {/* 视觉轨道与滑块均为 pointer-events-none，真实 input 覆盖整个开关区域，便于点击与键盘操作。 */}
      <span className="relative mt-0.5 inline-flex h-6 w-11 shrink-0">
        <input
          type="checkbox"
          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none rounded-full opacity-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-surface transition-colors peer-checked:bg-accent peer-disabled:opacity-40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-paper shadow-sm transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  )
}
