import { useTimerStore } from '@/stores'
import type { CompanionAction } from '@/types'

/**
 * 人物动作完全由现有 TimerStore 派生，不维护第二套状态。
 * 计时器刷新恢复后，这里会立即得到正确动作；视角切换不影响它。
 */
export function useCompanionAction(): CompanionAction {
  const status = useTimerStore((state) => state.snapshot?.status ?? 'idle')
  const sessionType = useTimerStore((state) => state.snapshot?.sessionType ?? 'focus')

  if (status === 'completed') return 'completed'
  if (status === 'interrupted') return 'interrupted'
  if (status === 'paused') return 'resting'
  if (status === 'running') return sessionType === 'break' ? 'resting' : 'studying'
  return 'idle'
}

export const actionLabels: Record<CompanionAction, string> = {
  idle: 'IDLE',
  studying: 'STUDYING',
  resting: 'RESTING',
  completed: 'COMPLETED',
  interrupted: 'INTERRUPTED',
}
