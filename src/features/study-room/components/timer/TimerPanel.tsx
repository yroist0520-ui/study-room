import { FocusTimer } from './FocusTimer'
import { TaskSelector } from './TaskSelector'
import { TimerControls } from './TimerControls'
import { TimerModeSelector } from './TimerModeSelector'

/** 自习室内的计时面板：关闭面板后计时仍在全局运行。 */
export function TimerPanel() {
  return (
    <div className="space-y-5">
      <FocusTimer />
      <TimerControls />
      <TaskSelector />
      <TimerModeSelector />
    </div>
  )
}
