import { AudioLines, ListChecks, Music2, ShieldCheck, Timer, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { RoomPanelId } from '@/stores'

interface RoomControlBarProps {
  activePanel: RoomPanelId
  onSelect: (panel: RoomPanelId) => void
}

const controls: Array<{ id: Exclude<RoomPanelId, null>; label: string; icon: LucideIcon }> = [
  { id: 'timer', label: 'Timer', icon: Timer },
  { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'ambience', label: 'Ambience', icon: AudioLines },
  { id: 'music', label: 'Music', icon: Music2 },
  { id: 'companions', label: 'Companions', icon: UsersRound },
  { id: 'guard', label: 'Guard', icon: ShieldCheck },
]

/** 底部悬浮控制栏：只提供入口与状态占位，不提前实现完整系统。 */
export function RoomControlBar({ activePanel, onSelect }: RoomControlBarProps) {
  return (
    <nav
      aria-label="自习室工具"
      className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))] sm:pb-6"
    >
      <div className="flex max-w-full items-center gap-1 overflow-x-auto border border-white/20 bg-black/25 p-1.5 sm:gap-2">
        {controls.map(({ id, label, icon: Icon }) => {
          const active = activePanel === id
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-expanded={active}
              onClick={() => onSelect(active ? null : id)}
              className={`flex min-h-[44px] min-w-[52px] flex-col items-center justify-center gap-1 px-2 text-[9px] uppercase tracking-[0.12em] transition-colors sm:min-w-[68px] ${
                active ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white'
              } focus-visible:outline focus-visible:outline-2 focus-visible:outline-white`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
