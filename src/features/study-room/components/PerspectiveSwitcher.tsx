import type { Perspective } from '@/types'

interface PerspectiveSwitcherProps {
  perspective: Perspective
  available: Record<Perspective, boolean>
  onChange: (perspective: Perspective) => void
}

/** 第一 / 第三视角切换；缺素材的视角仍可点击，但会显示明确的不可用状态。 */
export function PerspectiveSwitcher({ perspective, available, onChange }: PerspectiveSwitcherProps) {
  const options: Array<{ id: Perspective; label: string }> = [
    { id: 'first', label: '第一视角' },
    { id: 'third', label: '第三视角' },
  ]

  return (
    <div
      className="flex items-center gap-1 rounded-full border border-line bg-card/90 p-1 shadow-soft backdrop-blur-sm"
      role="group"
      aria-label="场景视角"
    >
      {options.map((option) => {
        const active = perspective === option.id
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={`press flex min-h-[38px] items-center gap-2 rounded-full px-3 text-xs transition-colors sm:px-4 ${
              active ? 'bg-accent text-white' : 'text-ink/60 hover:bg-sage hover:text-ink'
            } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
          >
            {option.label}
            {!available[option.id] && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" aria-label="素材暂不可用" />}
          </button>
        )
      })}
    </div>
  )
}
