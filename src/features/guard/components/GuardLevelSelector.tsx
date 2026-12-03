import { ShieldCheck } from 'lucide-react'
import { useGuardStore } from '@/stores'
import type { GuardLevel } from '@/types'
import { GUARD_LEVEL_DEFAULTS } from '@/types'

const levelMeta: Record<GuardLevel, { title: string; english: string; detail: string }> = {
  quiet: {
    title: '温柔',
    english: 'Quiet',
    detail: '只做必要的提醒，无交互提醒间隔较长，适合长时间沉浸。',
  },
  normal: {
    title: '普通',
    english: 'Normal',
    detail: '常规学习提醒，并关注页面离开与长时间无交互。',
  },
  strict: {
    title: '严格',
    english: 'Strict',
    detail: '提醒更及时，无交互提醒间隔更短。不会惩罚，也不会强制暂停计时。',
  },
}

/** 监督强度分段选择器：切换后立即生效。 */
export function GuardLevelSelector() {
  const level = useGuardStore((state) => state.level)
  const setLevel = useGuardStore((state) => state.setLevel)
  const enabled = useGuardStore((state) => state.enabled)

  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {(Object.keys(levelMeta) as GuardLevel[]).map((key) => {
        const meta = levelMeta[key]
        const active = level === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => void setLevel(key)}
            className={`flex min-h-[76px] flex-col items-start gap-1 rounded-2xl border p-4 text-left shadow-soft transition-colors hover-lift focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active ? 'border-accent bg-sage/60' : 'border-line hover:border-accent/60'
            } ${enabled ? '' : 'opacity-60'}`}
          >
            <span className="flex items-center gap-2">
              {active && <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
              <span className="font-cn-serif text-lg leading-none text-ink">{meta.title}</span>
              <span className="text-[11px] text-muted">{meta.english}</span>
            </span>
            <span className="mt-1 text-[11px] leading-4 text-muted">{meta.detail}</span>
            <span className="mt-auto rounded-full bg-sage px-2.5 py-0.5 text-[11px] text-accent-deep">
              无交互 {GUARD_LEVEL_DEFAULTS[key].idleIntervalMinutes} 分钟提醒
            </span>
          </button>
        )
      })}
    </div>
  )
}
