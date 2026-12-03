import { AudioLines, ListChecks, Music2, ShieldCheck, Timer, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { RoomPanelId } from '@/stores'

interface RoomControlBarProps {
  activePanel: RoomPanelId
  onSelect: (panel: RoomPanelId) => void
}

const controls: Array<{ id: Exclude<RoomPanelId, null>; label: string; icon: LucideIcon }> = [
  { id: 'timer', label: '专注计时', icon: Timer },
  { id: 'tasks', label: '学习任务', icon: ListChecks },
  { id: 'ambience', label: '环境音', icon: AudioLines },
  { id: 'music', label: '背景音乐', icon: Music2 },
  { id: 'companions', label: '学习陪伴', icon: UsersRound },
  { id: 'guard', label: '专注监督', icon: ShieldCheck },
]

/** 底部悬浮控制栏：只提供入口与状态占位，不提前实现完整系统。 */
export function RoomControlBar({ activePanel, onSelect }: RoomControlBarProps) {
  return (
    <nav
      aria-label="自习室工具"
      className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))] sm:pb-6"
    >
      <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-line bg-card/90 p-1.5 shadow-soft backdrop-blur-sm sm:gap-2">
        {controls.map(({ id, label, icon: Icon }) => {
          const active = activePanel === id
          return (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-expanded={active}
              onClick={() => onSelect(active ? null : id)}
              className={`press flex min-h-[44px] min-w-[52px] flex-col items-center justify-center gap-1 rounded-full px-2 text-[11px] transition-colors sm:min-w-[68px] ${
                active ? 'bg-accent text-white' : 'text-ink/60 hover:bg-sage hover:text-ink'
              } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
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
