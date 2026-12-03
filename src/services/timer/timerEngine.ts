import type { TimerSessionType, TimerSnapshot, TimerStatus } from '@/types'
import { createUuid } from '@/utils/uuid'

/**
 * 计时核心：纯函数，不依赖 React、定时器或数据库。
 * 所有剩余时间都根据时间戳计算，浏览器暂停 JavaScript 后回到页面也能得到正确结果。
 */

export type TimerAction = 'start' | 'pause' | 'resume' | 'abandon' | 'complete' | 'enter-break' | 'skip-break'

export interface TransitionOptions {
  targetSeconds?: number
  autoStart?: boolean
  taskId?: string | null
  sceneId?: string | null
  roomId?: string | null
}

export function validateMinutes(value: number, minimum = 1, maximum = 240): number {
  if (!Number.isFinite(value) || value < minimum || value > maximum) {
    throw new Error(`请输入 ${minimum} - ${maximum} 之间的分钟数`)
  }
  return Math.round(value)
}

/** 正计时模式下 targetSeconds 为 0。 */
export function createSnapshot(
  guestId: string,
  sessionType: TimerSessionType,
  targetSeconds: number,
  options: TransitionOptions = {},
): TimerSnapshot {
  const now = Date.now()
  return {
    id: guestId,
    guestId,
    sessionId: createUuid(),
    sessionType,
    status: 'idle',
    targetSeconds,
    startedAt: null,
    pausedAt: null,
    accumulatedSeconds: 0,
    taskId: options.taskId ?? null,
    sceneId: options.sceneId ?? null,
    roomId: options.roomId ?? null,
    cycle: 1,
    createdAt: now,
    updatedAt: now,
  }
}

/** 有效累计秒数 = 暂停前累计 + 当前运行区间（暂停区间不计入）。 */
export function elapsedSeconds(snapshot: TimerSnapshot, now = Date.now()): number {
  const running = snapshot.status === 'running' && snapshot.startedAt !== null
  const active = running ? Math.max(0, (now - (snapshot.startedAt as number)) / 1000) : 0
  return snapshot.accumulatedSeconds + active
}

/** 倒计时剩余秒数；targetSeconds 为 0 时表示正计时，始终返回 0。 */
export function remainingSeconds(snapshot: TimerSnapshot, now = Date.now()): number {
  if (snapshot.targetSeconds <= 0) return 0
  return Math.max(0, snapshot.targetSeconds - elapsedSeconds(snapshot, now))
}

export function isFinished(snapshot: TimerSnapshot, now = Date.now()): boolean {
  return (
    (snapshot.status === 'running' || snapshot.status === 'paused') &&
    snapshot.targetSeconds > 0 &&
    elapsedSeconds(snapshot, now) >= snapshot.targetSeconds
  )
}

/** 单一状态机：所有状态迁移都从这里产生，避免组件里散落判断。 */
export function transition(snapshot: TimerSnapshot, action: TimerAction, options: TransitionOptions = {}): TimerSnapshot {
  const now = Date.now()
  const next: TimerSnapshot = { ...snapshot, updatedAt: now }

  switch (action) {
    case 'start': {
      if (snapshot.status === 'running') return snapshot
      if (snapshot.status === 'paused') return transition(snapshot, 'resume', options)
      return {
        ...next,
        sessionId: createUuid(),
        status: 'running',
        targetSeconds: options.targetSeconds ?? snapshot.targetSeconds,
        startedAt: now,
        pausedAt: null,
        accumulatedSeconds: 0,
        taskId: options.taskId ?? snapshot.taskId,
        sceneId: options.sceneId ?? snapshot.sceneId,
        roomId: options.roomId ?? snapshot.roomId,
      }
    }
    case 'pause': {
      if (snapshot.status !== 'running') return snapshot
      return {
        ...next,
        status: 'paused',
        accumulatedSeconds: elapsedSeconds(snapshot, now),
        startedAt: null,
        pausedAt: now,
      }
    }
    case 'resume': {
      if (snapshot.status !== 'paused') return snapshot
      return { ...next, status: 'running', startedAt: now, pausedAt: null }
    }
    case 'abandon': {
      if (snapshot.status === 'interrupted' || snapshot.status === 'completed') return snapshot
      return {
        ...next,
        status: 'interrupted',
        accumulatedSeconds: elapsedSeconds(snapshot, now),
        startedAt: null,
        pausedAt: now,
      }
    }
    case 'complete': {
      if (snapshot.status === 'completed') return snapshot
      return {
        ...next,
        status: 'completed',
        accumulatedSeconds: elapsedSeconds(snapshot, now),
        startedAt: null,
        pausedAt: now,
      }
    }
    case 'enter-break': {
      const breakSnapshot = createSnapshot(snapshot.guestId, 'break', options.targetSeconds ?? snapshot.targetSeconds, {
        taskId: snapshot.taskId,
        sceneId: snapshot.sceneId,
        roomId: snapshot.roomId,
      })
      breakSnapshot.cycle = snapshot.cycle
      return options.autoStart
        ? { ...breakSnapshot, status: 'running', startedAt: now }
        : breakSnapshot
    }
    case 'skip-break': {
      const focusSnapshot = createSnapshot(snapshot.guestId, 'focus', options.targetSeconds ?? snapshot.targetSeconds, {
        taskId: snapshot.taskId,
        sceneId: snapshot.sceneId,
        roomId: snapshot.roomId,
      })
      focusSnapshot.cycle = snapshot.cycle + 1
      return focusSnapshot
    }
    default:
      return snapshot
  }
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safe / 60)
  const rest = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function isTerminal(status: TimerStatus): boolean {
  return status === 'completed' || status === 'interrupted'
}
