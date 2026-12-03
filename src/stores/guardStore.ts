import { create } from 'zustand'
import { getGuardSettings, recordGuardEvent, updateGuardSettings } from '@/db/guard'
import {
  queryCameraPermission,
  requestCameraPermission,
  stopCameraStream,
} from '@/services/guard/cameraService'
import { useUserStore } from './userStore'
import {
  GUARD_LEVEL_DEFAULTS,
  type CameraPermissionState,
  type GuardAlertKey,
  type GuardEventType,
  type GuardLevel,
  type GuardNotice,
  type GuardSettings,
} from '@/types'

interface GuardState {
  settings: GuardSettings | null
  hydrated: boolean
  /** 已加载数据所属的作用域；作用域变化时必须重新加载。 */
  hydratedScope: string | null
  /** 监督官总开关 */
  enabled: boolean
  level: GuardLevel
  /** 临时暂停提醒，不影响学习计时器 */
  isPaused: boolean
  /** 暂停截止时间戳，用于到时自动恢复 */
  pausedUntil: number | null
  /** 当前页面是否可见 */
  isPageVisible: boolean
  /** 当前窗口是否获得焦点 */
  isWindowFocused: boolean
  /** 最后一次有效交互时间戳 */
  lastInteractionAt: number
  /** 当前无交互时长（秒），由时间戳计算而非累加 */
  idleDuration: number
  /** 用户是否希望启用摄像头辅助（偏好） */
  cameraPreference: boolean
  /** 浏览器真实的摄像头授权状态 */
  cameraPermission: CameraPermissionState
  /** 摄像头授权相关的说明文案 */
  cameraMessage: string
  /** 当前的轻提示通知 */
  notice: GuardNotice | null
  /** 最近一次触发某类事件的时间戳，用于去重 */
  lastEventAt: Partial<Record<GuardEventType, number>>
  /** 最近一次无交互提醒的时间戳，用于按间隔重复提醒 */
  lastIdleReminderAt: number | null

  hydrate: () => Promise<void>
  setEnabled: (enabled: boolean) => Promise<void>
  setLevel: (level: GuardLevel) => Promise<void>
  setAlert: (key: GuardAlertKey, value: boolean) => Promise<void>
  setReminderInterval: (minutes: number) => Promise<void>
  pauseFor: (minutes: number) => void
  resume: () => void
  setPageVisible: (visible: boolean) => void
  setWindowFocused: (focused: boolean) => void
  markInteraction: () => void
  refreshIdleDuration: () => void
  setCameraPreference: (value: boolean) => Promise<void>
  enableCamera: () => Promise<void>
  disableCamera: () => Promise<void>
  refreshCameraPermission: () => Promise<void>
  showNotice: (notice: GuardNotice) => void
  dismissNotice: () => void
  /** 检查是否达到无交互提醒阈值；返回是否触发了提醒 */
  checkIdleReminder: () => boolean
  /** 内部：记录事件并去重 */
  logEvent: (eventType: GuardEventType, options?: { roomId?: string | null; duration?: number | null }) => Promise<void>
}

const DEFAULT_SETTINGS: GuardSettings = {
  id: '',
  guestId: '',
  enabled: false,
  level: 'quiet',
  visibilityAlert: true,
  idleAlert: true,
  focusCompleteAlert: true,
  breakCompleteAlert: true,
  reminderInterval: 20,
  cameraPreference: false,
  updatedAt: 0,
}

/** 相同类型事件的最短间隔（毫秒），避免高频写入数据库。 */
const EVENT_DEDUPE_WINDOW = 3_000

function settingsPatch(patch: Partial<GuardSettings>): Partial<GuardSettings> {
  return { ...patch, updatedAt: Date.now() }
}

/**
 * 监督官状态中心。
 * 只管理状态与持久化，不直接操作 DOM 事件；监听逻辑封装在 hooks/useGuardMonitor 中。
 */
export const useGuardStore = create<GuardState>((set, get) => ({
  settings: null,
  hydrated: false,
  hydratedScope: null,
  enabled: false,
  level: 'quiet',
  isPaused: false,
  pausedUntil: null,
  isPageVisible: typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  isWindowFocused: typeof document === 'undefined' ? true : document.hasFocus(),
  lastInteractionAt: Date.now(),
  idleDuration: 0,
  cameraPreference: false,
  cameraPermission: 'unknown',
  cameraMessage: '',
  notice: null,
  lastEventAt: {},
  lastIdleReminderAt: null,

  hydrate: async () => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    // 作用域变化（切换账号）时必须重新读取，否则会显示上一个账号的监督设置。
    if (get().hydrated && get().hydratedScope === scopeId) return
    const settings = await getGuardSettings(scopeId)
    const permission = await queryCameraPermission()
    set({
      settings,
      hydrated: true,
      hydratedScope: scopeId,
      enabled: settings.enabled,
      level: settings.level,
      cameraPreference: settings.cameraPreference,
      cameraPermission: permission,
      lastInteractionAt: Date.now(),
    })
  },

  setEnabled: async (enabled) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    // 关闭总开关时立即释放摄像头资源并恢复默认交互时间。
    // 数据库中的 cameraPreference 保持不变，便于重新开启后恢复用户之前的设置。
    if (!enabled) {
      stopCameraStream()
      const permission = await queryCameraPermission()
      set({
        enabled: false,
        isPaused: false,
        pausedUntil: null,
        cameraPreference: false,
        cameraPermission: permission,
        lastInteractionAt: Date.now(),
        idleDuration: 0,
        notice: null,
      })
      await updateGuardSettings(scopeId, settingsPatch({ enabled: false }))
      return
    }
    // 重新开启：恢复用户此前保存的摄像头偏好。
    const saved = await getGuardSettings(scopeId)
    const permission = await queryCameraPermission()
    set({
      enabled: true,
      cameraPreference: saved.cameraPreference && permission === 'granted',
      cameraPermission: permission,
      lastInteractionAt: Date.now(),
    })
    await updateGuardSettings(scopeId, settingsPatch({ enabled: true }))
  },

  setLevel: async (level) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    // 切换等级立即生效，并同步默认的无交互提醒间隔。
    const interval = GUARD_LEVEL_DEFAULTS[level].idleIntervalMinutes
    set({ level, settings: get().settings ? { ...get().settings!, level, reminderInterval: interval } : null })
    await updateGuardSettings(scopeId, settingsPatch({ level, reminderInterval: interval }))
  },

  setAlert: async (key, value) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    const map: Record<GuardAlertKey, keyof GuardSettings> = {
      visibility: 'visibilityAlert',
      idle: 'idleAlert',
      focusComplete: 'focusCompleteAlert',
      breakComplete: 'breakCompleteAlert',
    }
    const field = map[key]
    set({ settings: get().settings ? { ...get().settings!, [field]: value } : null })
    await updateGuardSettings(scopeId, settingsPatch({ [field]: value }))
  },

  setReminderInterval: async (minutes) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    set({ settings: get().settings ? { ...get().settings!, reminderInterval: minutes } : null })
    await updateGuardSettings(scopeId, settingsPatch({ reminderInterval: minutes }))
  },

  pauseFor: (minutes) => {
    set({ isPaused: true, pausedUntil: Date.now() + minutes * 60_000 })
  },

  resume: () => set({ isPaused: false, pausedUntil: null }),

  setPageVisible: (visible) => {
    const previous = get().isPageVisible
    if (previous === visible) return
    set({ isPageVisible: visible })
  },

  setWindowFocused: (focused) => {
    const previous = get().isWindowFocused
    if (previous === focused) return
    set({ isWindowFocused: focused })
  },

  markInteraction: () =>
    set((state) => ({
      lastInteractionAt: Date.now(),
      idleDuration: 0,
      // 产生有效交互即结束当前这一轮无交互，重新武装下一次提醒。
      lastIdleReminderAt: null,
      // 用户已有回应时收起无交互提示，避免提示长时间停留。
      notice: state.notice?.kind === 'idle' ? null : state.notice,
    })),

  refreshIdleDuration: () => {
    set({ idleDuration: Math.max(0, (Date.now() - get().lastInteractionAt) / 1000) })
  },

  setCameraPreference: async (value) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    set({ cameraPreference: value })
    await updateGuardSettings(scopeId, settingsPatch({ cameraPreference: value }))
  },

  enableCamera: async () => {
    const scopeId = useUserStore.getState().scopeId
    const result = await requestCameraPermission()
    set({ cameraPermission: result.state, cameraMessage: result.message })
    if (!result.ok) return
    set({ cameraPreference: true })
    if (scopeId) await updateGuardSettings(scopeId, settingsPatch({ cameraPreference: true }))
  },

  disableCamera: async () => {
    const scopeId = useUserStore.getState().scopeId
    stopCameraStream()
    const permission = await queryCameraPermission()
    set({
      cameraPreference: false,
      cameraPermission: permission,
      cameraMessage: '摄像头辅助已关闭，摄像头已释放。',
    })
    if (scopeId) await updateGuardSettings(scopeId, settingsPatch({ cameraPreference: false }))
  },

  refreshCameraPermission: async () => {
    const permission = await queryCameraPermission()
    const { cameraPreference } = get()
    set({
      cameraPermission: permission,
      // 用户在浏览器层面撤销授权时，偏好同步失效，界面不再显示「已启用」。
      cameraPreference: permission === 'granted' ? cameraPreference : false,
    })
  },

  showNotice: (notice) => set({ notice }),
  dismissNotice: () => set({ notice: null }),

  checkIdleReminder: () => {
    const state = get()
    if (!state.enabled || state.isPaused) return false
    if (!state.settings?.idleAlert) return false
    const threshold = (state.settings?.reminderInterval ?? 20) * 60_000
    const now = Date.now()
    if (now - state.lastInteractionAt < threshold) return false
    // 已经提醒过：需要再经过一个完整间隔才再次提醒，避免频繁打断。
    // 温柔模式因为间隔本身就长，自然不会重复打扰。
    if (state.lastIdleReminderAt !== null && now - state.lastIdleReminderAt < threshold) return false
    void state.logEvent('IDLE_REMINDER')
    set({ lastIdleReminderAt: now })
    state.showNotice({
      id: `idle-${now}`,
      kind: 'idle',
      title: '还在专注吗',
      body: '已经有一段时间没有操作了。如果正在阅读或思考，可以继续保持。',
      at: now,
    })
    return true
  },

  logEvent: async (eventType, options = {}) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    const now = Date.now()
    const last = get().lastEventAt[eventType]
    if (last !== undefined && now - last < EVENT_DEDUPE_WINDOW) return
    set({ lastEventAt: { ...get().lastEventAt, [eventType]: now } })
    await recordGuardEvent(scopeId, eventType, { ...options, occurredAt: now })
  },
}))

export { DEFAULT_SETTINGS }

// 开发环境调试入口：仅在 vite dev 下挂载，用于自动化测试模拟长时间无交互等场景。
// 生产构建中 import.meta.env.DEV 为 false，这段代码不会执行。
if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __studyRoomGuard?: unknown }).__studyRoomGuard = {
    store: useGuardStore,
    /** 把最后交互时间回拨，用于验证无交互提醒。 */
    simulateIdle(seconds: number) {
      useGuardStore.setState({ lastInteractionAt: Date.now() - seconds * 1000 })
    },
    /** 手动触发一次检查，与定时器走同一条判断路径。 */
    checkIdle() {
      return useGuardStore.getState().checkIdleReminder()
    },
  }
}
