import { useTasks } from '@/hooks'
import { useTimerStore } from '@/stores'

/** 在自习室计时面板中选择当前专注绑定的任务。 */
export function TaskSelector() {
  const { data: tasks } = useTasks()
  const selectedTaskId = useTimerStore((state) => state.settings.selectedTaskId)
  const setTask = useTimerStore((state) => state.setTask)

  const currentTask = tasks?.find((task) => task.id === selectedTaskId)

  return (
    <div className="border-t border-line pt-3">
      <p className="text-xs font-medium text-ink/60">当前任务</p>
      <select
        aria-label="选择当前任务"
        value={selectedTaskId ?? ''}
        onChange={(event) => setTask(event.target.value || null)}
        className="mt-2 min-h-[44px] w-full rounded-2xl border border-line bg-card px-3 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <option value="">未绑定任务</option>
        {tasks?.map((task) => (
          <option key={task.id} value={task.id}>
            {task.title}
          </option>
        ))}
      </select>
      {currentTask && <p className="mt-2 text-xs text-ink/50">{currentTask.title}</p>}
    </div>
  )
}
