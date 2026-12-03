import type { Perspective } from '@/types'

interface PerspectiveSwitcherProps {
  perspective: Perspective
  available: Record<Perspective, boolean>
  onChange: (perspective: Perspective) => void
}

/** 第一 / 第三视角切换；缺素材的视角仍可点击，但会显示明确的不可用状态。 */
export function PerspectiveSwitcher({ perspective, available, onChange }: PerspectiveSwitcherProps) {
  const options: Array<{ id: Perspective; label: string }> = [
    { id: 'first', label: 'First person' },
    { id: 'third', label: 'Third person' },
  ]

  return (
    <div className="flex items-center gap-1 border border-white/20 bg-black/25 p-1" role="group" aria-label="场景视角">
      {options.map((option) => {
        const active = perspective === option.id
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.id)}
            className={`flex min-h-[38px] items-center gap-2 px-3 text-[10px] uppercase tracking-[0.16em] transition-colors sm:px-4 ${
              active ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white'
            } focus-visible:outline focus-visible:outline-2 focus-visible:outline-white`}
          >
            {option.label}
            {!available[option.id] && <span className="h-1 w-1 bg-white/35" aria-label="素材不可用" />}
          </button>
        )
      })}
    </div>
  )
}
