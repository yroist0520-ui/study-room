import { create } from 'zustand'
import { playCompletionChime } from '@/services/audio/chime'
import {
  createSnapshot,
  elapsedSeconds,
  remainingSeconds,
  transition,
  validateMinutes,
  type TimerAction,
} from '@/services/timer/timerEngine'
import {
  buildDefaultSettings,
  getTimerSettings,
  getTimerSnapshot,
  saveSessionRecord,
  saveTimerSettings,
  saveTimerSnapshot,
} from '@/services/timer/timerService'
import { useRoomStore } from './roomStore'
import { useUserStore } from './userStore'
import type { TimerModeId, TimerSettings, TimerSnapshot } from '@/types'

export interface CompletionNotice {
  sessionType: 'focus' | 'break'
  durationSec: number
  at: number
}

interface TimerState {
  settings: TimerSettings
  snapshot: TimerSnapshot | null
  remainingSec: number
  elapsedSec: number
  hydrated: boolean
  /** 已加载数据所属的作用域；作用域变化时必须重新加载。 */
  hydratedScope: string | null
  completion: CompletionNotice | null
  soundBlocked: boolean
  hydrate: () => Promise<void>
  tick: (now?: number) => void
  updateSettings: (patch: Partial<TimerSettings>) => void
  setMode: (modeId: TimerModeId) => void
  setCustomMinutes: (focusMinutes: number, breakMinutes: number) => void
  setTask: (taskId: string | null) => void
  start: () => void
  pause: () => void
  resume: () => void
  abandon: () => void
  complete: () => void
  enterBreak: () => void
  skipBreak: () => void
  dismissCompletion: () => void
}

function targetFor(settings: TimerSettings, sessionType: 'focus' | 'break'): number {
  if (settings.modeId === 'countup') return 0
  const minutes = sessionType === 'focus' ? settings.focusMinutes : settings.breakMinutes
  return validateMinutes(minutes, 1, 240) * 60
}

/** TimerStore 只持有快照与设置，核心计算由 timerEngine 完成，持久化由 timerService 负责。 */
export const useTimerStore = create<TimerState>((set, get) => {
  const commit = (snapshot: TimerSnapshot) => {
    set({
      snapshot,
      remainingSec: remainingSeconds(snapshot),
      elapsedSec: elapsedSeconds(snapshot),
    })
    void saveTimerSnapshot(snapshot)
  }

  const apply = (action: TimerAction) => {
    const snapshot = get().snapshot
    if (!snapshot) return
    commit(transition(snapshot, action))
  }

  return {
    settings: buildDefaultSettings(''),
    snapshot: null,
    remainingSec: 25 * 60,
    elapsedSec: 0,
    hydrated: false,
    hydratedScope: null,
    completion: null,
    soundBlocked: false,

    hydrate: async () => {
      const scopeId = useUserStore.getState().scopeId
      if (!scopeId) return
      // 作用域变化（切换账号）时必须重新读取，否则会把上一个账号的计时状态带过来。
      if (get().hydrated && get().hydratedScope === scopeId) return
      const [settings, snapshot] = await Promise.all([getTimerSettings(scopeId), getTimerSnapshot(scopeId)])
      set({
        settings,
        snapshot,
        remainingSec: snapshot ? remainingSeconds(snapshot) : targetFor(settings, 'focus'),
        elapsedSec: snapshot ? elapsedSeconds(snapshot) : 0,
        hydrated: true,
        hydratedScope: scopeId,
      })
    },

    tick: (now = Date.now()) => {
      const snapshot = get().snapshot
      if (!snapshot || snapshot.status !== 'running') return
      set({ remainingSec: remainingSeconds(snapshot, now), elapsedSec: elapsedSeconds(snapshot, now) })
    },

    updateSettings: (patch) => {
      const settings = { ...get().settings, ...patch, updatedAt: Date.now() }
      set({ settings })
      void saveTimerSettings(settings)
    },

    setMode: (modeId) => {
      const presetMinutes: Partial<Record<TimerModeId, { focusMinutes: number; breakMinutes: number }>> = {
        'preset-25-5': { focusMinutes: 25, breakMinutes: 5 },
        'preset-50-10': { focusMinutes: 50, breakMinutes: 10 },
        'preset-90-20': { focusMinutes: 90, breakMinutes: 20 },
      }
      const settings = {
        ...get().settings,
        ...presetMinutes[modeId],
        modeId,
        updatedAt: Date.now(),
      }
      set({ settings })
      void saveTimerSettings(settings)
      const scopeId = useUserStore.getState().scopeId
      const snapshot = createSnapshot(scopeId, 'focus', targetFor(settings, 'focus'), {
        taskId: settings.selectedTaskId,
      })
      commit(snapshot)
    },

    setCustomMinutes: (focusMinutes, breakMinutes) => {
      const settings = {
        ...get().settings,
        modeId: 'custom' as TimerModeId,
        focusMinutes: validateMinutes(focusMinutes),
        breakMinutes: validateMinutes(breakMinutes),
        updatedAt: Date.now(),
      }
      set({ settings })
      void saveTimerSettings(settings)
      const snapshot = createSnapshot(useUserStore.getState().scopeId, 'focus', settings.focusMinutes * 60, {
        taskId: settings.selectedTaskId,
      })
      commit(snapshot)
    },

    setTask: (taskId) => {
      const settings = { ...get().settings, selectedTaskId: taskId, updatedAt: Date.now() }
      set({ settings })
      void saveTimerSettings(settings)
      const snapshot = get().snapshot
      if (snapshot) commit({ ...snapshot, taskId, updatedAt: Date.now() })
    },

    start: () => {
      const { settings, snapshot } = get()
      const scopeId = useUserStore.getState().scopeId
      const room = useRoomStore.getState()
      const sessionType = snapshot?.sessionType ?? 'focus'
      const context = {
        taskId: settings.selectedTaskId,
        sceneId: room.currentSceneId,
        roomId: room.roomId,
      }
      const base =
        snapshot ??
        createSnapshot(scopeId, sessionType, targetFor(settings, sessionType), context)
      commit(transition(base, 'start', context))
    },

    pause: () => apply('pause'),
    resume: () => apply('resume'),

    abandon: () => {
      const snapshot = get().snapshot
      if (!snapshot) return
      const next = transition(snapshot, 'abandon')
      void saveSessionRecord(snapshot.guestId, next)
      commit(next)
    },

    complete: () => {
      const { settings, snapshot } = get()
      if (!snapshot || snapshot.status === 'completed') return
      const next = transition(snapshot, 'complete')
      void saveSessionRecord(snapshot.guestId, next)
      set({
        completion: {
          sessionType: next.sessionType,
          durationSec: Math.round(elapsedSeconds(next)),
          at: Date.now(),
        },
        soundBlocked: settings.soundEnabled ? !playCompletionChime() : false,
      })
      commit(next)
      if (next.sessionType === 'focus' && settings.autoStartBreak) get().enterBreak()
    },

    enterBreak: () => {
      const { settings, snapshot } = get()
      if (!snapshot) return
      commit(
        transition(snapshot, 'enter-break', {
          targetSeconds: targetFor(settings, 'break'),
          autoStart: settings.autoStartBreak,
        }),
      )
    },

    skipBreak: () => {
      const { settings, snapshot } = get()
      if (!snapshot) return
      commit(
        transition(snapshot, 'skip-break', {
          targetSeconds: targetFor(settings, 'focus'),
        }),
      )
    },

    dismissCompletion: () => set({ completion: null }),
  }
})

// 开发环境调试入口：仅在 vite dev 下挂载，用于自动化测试验证学习节奏提醒。
if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __studyRoomTimerStore?: unknown }).__studyRoomTimerStore = useTimerStore
}
