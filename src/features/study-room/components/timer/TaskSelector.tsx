import { useTasks } from '@/hooks'
import { useTimerStore } from '@/stores'

/** 在自习室计时面板中选择当前专注绑定的任务。 */
export function TaskSelector() {
  const { data: tasks } = useTasks()
  const selectedTaskId = useTimerStore((state) => state.settings.selectedTaskId)
  const setTask = useTimerStore((state) => state.setTask)

  const currentTask = tasks?.find((task) => task.id === selectedTaskId)

  return (
    <div className="border-t border-white/10 pt-3">
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Current task</p>
      <select
        aria-label="选择当前任务"
        value={selectedTaskId ?? ''}
        onChange={(event) => setTask(event.target.value || null)}
        className="mt-2 min-h-[44px] w-full border border-white/20 bg-[#1b1c1a] px-3 text-sm text-white"
      >
        <option value="">No task selected</option>
        {tasks?.map((task) => (
          <option key={task.id} value={task.id}>
            {task.title}
          </option>
        ))}
      </select>
      {currentTask && <p className="mt-2 text-xs text-white/45">{currentTask.title}</p>}
    </div>
  )
}
