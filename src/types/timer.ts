/** 计时器状态：计时核心在 services/timer/timerEngine，Store 只保存快照。 */
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed' | 'interrupted'
export type TimerSessionType = 'focus' | 'break'
export type TimerModeId = 'preset-25-5' | 'preset-50-10' | 'preset-90-20' | 'custom' | 'countup'

/** 用户可配置的计时偏好 */
export interface TimerSettings {
  id: string
  guestId: string
  modeId: TimerModeId
  focusMinutes: number
  breakMinutes: number
  autoStartBreak: boolean
  soundEnabled: boolean
  selectedTaskId: string | null
  updatedAt: number
}

/** 可持久化到 IndexedDB 的计时器快照 */
export interface TimerSnapshot {
  id: string
  guestId: string
  sessionId: string
  sessionType: TimerSessionType
  status: TimerStatus
  targetSeconds: number
  /** 0 表示正计时，没有目标时长 */
  startedAt: number | null
  pausedAt: number | null
  /** 暂停时已累计的有效秒数 */
  accumulatedSeconds: number
  taskId: string | null
  sceneId: string | null
  roomId: string | null
  cycle: number
  createdAt: number
  updatedAt: number
}
