import { Link } from 'react-router-dom'
import { CompanionSettings } from '@/features/companions/components'
import { GuardRoomPanel } from '@/features/guard/components/GuardRoomPanel'
import { useTasks } from '@/hooks'
import { useTimerStore } from '@/stores'
import { AmbienceSelector } from './AmbienceSelector'
import { MusicPlayer } from './MusicPlayer'
import { TimerPanel } from './timer'

interface ToolPanelContentProps {
  panel: 'timer' | 'tasks' | 'ambience' | 'music' | 'companions' | 'guard'
}

function RoomTaskPanel() {
  const { data: tasks } = useTasks()
  const selectedTaskId = useTimerStore((state) => state.settings.selectedTaskId)
  const setTask = useTimerStore((state) => state.setTask)

  return (
    <div className="space-y-3">
      {!tasks?.length && <p className="text-xs text-ink/50">还没有任务。先创建一条，再绑定到当前专注。</p>}
      {tasks?.slice(0, 6).map((task) => (
        <button
          key={task.id}
          type="button"
          onClick={() => setTask(task.id)}
          className={`press flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border px-3 text-left text-xs transition-colors ${
            selectedTaskId === task.id
              ? 'border-accent bg-sage text-ink'
              : 'border-line text-ink/65 hover:border-accent hover:bg-sage/60 hover:text-ink'
          } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
        >
          <span className="truncate">{task.title}</span>
          <span className="shrink-0 text-[10px] text-ink/45">{task.status}</span>
        </button>
      ))}
      <Link
        to="/study/tasks"
        className="press inline-flex min-h-[44px] items-center rounded-full border border-line px-5 py-2 text-xs text-ink/70 transition-colors hover:border-accent hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        管理全部任务
      </Link>
    </div>
  )
}

/** 根据控制入口渲染真实学习工具。 */
export function ToolPanelContent({ panel }: ToolPanelContentProps) {
  if (panel === 'timer') return <TimerPanel />
  if (panel === 'tasks') return <RoomTaskPanel />
  if (panel === 'ambience') return <AmbienceSelector />
  if (panel === 'music') return <MusicPlayer />
  if (panel === 'companions') return <CompanionSettings />
  if (panel === 'guard') return <GuardRoomPanel />

  return null
}
