import { useEffect, useRef } from 'react'
import { useGuardStore, useTimerStore } from '@/stores'
import type { GuardNotice } from '@/types'

/** 无交互检测的检查间隔；时长计算全部基于时间戳，不做累加。 */
const IDLE_CHECK_INTERVAL = 5_000
/** pointermove 的节流间隔，避免高频事件。 */
const POINTER_THROTTLE = 1_000

/** 提醒文案的统一出口：所有措辞保持温和，不做分心判定。 */
export const GUARD_MESSAGES = {
  away: {
    title: '暂时离开了学习空间',
    body: '回来后继续吧，计时器会一直等你。',
  },
  back: {
    title: '欢迎回来',
    body: '继续刚才的专注时间就好。',
  },
  idle: {
    title: '还在专注吗',
    body: '已经有一段时间没有操作了。如果正在阅读或思考，可以继续保持。',
  },
  focusStart: {
    title: '新的专注时段开始了',
    body: '这一段就交给你了。',
  },
  focusComplete: {
    title: '这一段专注结束了',
    body: '可以稍作休息，喝口水。',
  },
  breakComplete: {
    title: '休息时间结束',
    body: '准备好继续了吗？',
  },
  interrupted: {
    title: '这次学习暂时停下了',
    body: '之后可以继续，不着急。',
  },
} as const

function makeNotice(kind: GuardNotice['kind'], message: { title: string; body: string }): GuardNotice {
  return {
    id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title: message.title,
    body: message.body,
    at: Date.now(),
  }
}

/**
 * 监督官运行时监听。
 *
 * 约束：
 * - 只在自习室页面生效，避免在其他页面打扰用户。
 * - 监听器在依赖变化时正确清理，不会重复注册。
 * - 不修改计时器状态，也不终止正在运行的计时。
 *
 * @param active 当前页面是否需要启用监测（自习室页面传 true）。
 */
export function useGuardMonitor(active: boolean): void {
  const enabled = useGuardStore((state) => state.enabled)
  const isPaused = useGuardStore((state) => state.isPaused)
  const pausedUntil = useGuardStore((state) => state.pausedUntil)
  const focusCompleteAlert = useGuardStore((state) => state.settings?.focusCompleteAlert ?? true)
  const breakCompleteAlert = useGuardStore((state) => state.settings?.breakCompleteAlert ?? true)

  // 仅在自习室页面且监督官开启时运行。
  const running = active && enabled

  // 记录上次已处理的计时器状态，避免同一事件重复触发。
  const lastTimerRef = useRef<{ sessionId: string; status: string; sessionType: string } | null>(null)
  const lastPointerAt = useRef(0)
  const awaySinceRef = useRef<number | null>(null)

  // 暂停到期后自动恢复提醒。
  useEffect(() => {
    if (!isPaused || !pausedUntil) return
    const remaining = pausedUntil - Date.now()
    if (remaining <= 0) {
      useGuardStore.getState().resume()
      return
    }
    const timer = window.setTimeout(() => useGuardStore.getState().resume(), remaining)
    return () => window.clearTimeout(timer)
  }, [isPaused, pausedUntil])

  // 页面可见性监测。
  useEffect(() => {
    if (!running) return

    const handleVisibility = () => {
      const visible = document.visibilityState === 'visible'
      const current = useGuardStore.getState()
      current.setPageVisible(visible)

      if (visible) {
        const awaySince = awaySinceRef.current
        awaySinceRef.current = null
        if (awaySince !== null && current.settings?.visibilityAlert) {
          const duration = Math.round((Date.now() - awaySince) / 1000)
          void current.logEvent('PAGE_VISIBLE', { duration })
          current.showNotice(makeNotice('back', GUARD_MESSAGES.back))
        }
        // 返回页面时视为一次有效交互，重置无交互计时。
        current.markInteraction()
        return
      }

      awaySinceRef.current = Date.now()
      void current.logEvent('PAGE_HIDDEN')
      if (current.settings?.visibilityAlert) {
        current.showNotice(makeNotice('away', GUARD_MESSAGES.away))
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [running])

  // 窗口焦点监测。
  useEffect(() => {
    if (!running) return

    const handleFocus = () => {
      const current = useGuardStore.getState()
      current.setWindowFocused(true)
      void current.logEvent('WINDOW_FOCUS')
      current.markInteraction()
    }
    const handleBlur = () => {
      const current = useGuardStore.getState()
      current.setWindowFocused(false)
      void current.logEvent('WINDOW_BLUR')
    }

    window.addEventListener('focus', handleFocus)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('blur', handleBlur)
    }
  }, [running])

  // 用户交互监测：pointerdown / pointermove（节流）/ keydown / touchstart / scroll。
  useEffect(() => {
    if (!running) return

    const handleInteraction = () => useGuardStore.getState().markInteraction()
    const handlePointerMove = () => {
      const now = Date.now()
      if (now - lastPointerAt.current < POINTER_THROTTLE) return
      lastPointerAt.current = now
      handleInteraction()
    }

    const options: AddEventListenerOptions = { passive: true }
    document.addEventListener('pointerdown', handleInteraction, options)
    document.addEventListener('pointermove', handlePointerMove, options)
    document.addEventListener('keydown', handleInteraction, options)
    document.addEventListener('touchstart', handleInteraction, options)
    document.addEventListener('scroll', handleInteraction, options)

    return () => {
      document.removeEventListener('pointerdown', handleInteraction)
      document.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('keydown', handleInteraction)
      document.removeEventListener('touchstart', handleInteraction)
      document.removeEventListener('scroll', handleInteraction)
    }
  }, [running])

  // 无交互提醒：只在监督官开启且未暂停时生效。
  useEffect(() => {
    if (!running || isPaused) return

    const check = () => {
      const current = useGuardStore.getState()
      current.refreshIdleDuration()
      current.checkIdleReminder()
    }

    const timer = window.setInterval(check, IDLE_CHECK_INTERVAL)
    return () => window.clearInterval(timer)
  }, [running, isPaused])

  // 学习节奏提醒：读取现有 TimerStore 的真实状态，不建立第二套计时器。
  useEffect(() => {
    if (!running) return

    const unsubscribe = useTimerStore.subscribe((state) => {
      const snapshot = state.snapshot
      if (!snapshot) return
      const previous = lastTimerRef.current
      const currentKey = `${snapshot.sessionId}:${snapshot.status}:${snapshot.sessionType}`
      const previousKey = previous ? `${previous.sessionId}:${previous.status}:${previous.sessionType}` : ''
      if (currentKey === previousKey) return
      lastTimerRef.current = {
        sessionId: snapshot.sessionId,
        status: snapshot.status,
        sessionType: snapshot.sessionType,
      }

      const guard = useGuardStore.getState()
      if (guard.isPaused) return

      // 专注开始
      if (snapshot.status === 'running' && snapshot.sessionType === 'focus') {
        const justStarted = !previous || previous.status !== 'running' || previous.sessionId !== snapshot.sessionId
        if (justStarted) {
          void guard.logEvent('FOCUS_REMINDER')
          guard.showNotice(makeNotice('focus', GUARD_MESSAGES.focusStart))
        }
        return
      }

      // 专注完成
      if (snapshot.status === 'completed' && snapshot.sessionType === 'focus') {
        if (previous?.status === 'completed') return
        if (!focusCompleteAlert) return
        void guard.logEvent('FOCUS_REMINDER')
        guard.showNotice(makeNotice('focus', GUARD_MESSAGES.focusComplete))
        return
      }

      // 休息结束
      if (snapshot.status === 'completed' && snapshot.sessionType === 'break') {
        if (previous?.status === 'completed') return
        if (!breakCompleteAlert) return
        void guard.logEvent('BREAK_REMINDER')
        guard.showNotice(makeNotice('break', GUARD_MESSAGES.breakComplete))
        return
      }

      // 中断
      if (snapshot.status === 'interrupted') {
        if (previous?.status === 'interrupted') return
        guard.showNotice(makeNotice('interrupted', GUARD_MESSAGES.interrupted))
      }
    })

    return () => unsubscribe()
  }, [running, focusCompleteAlert, breakCompleteAlert])
}
