import { useEffect } from 'react'
import { isFinished } from '@/services/timer/timerEngine'
import { useTimerStore, useUserStore } from '@/stores'

/**
 * 全局计时运行时：面板关闭后仍然继续。
 * 定时器只负责刷新显示；真实时间由 timerEngine 的时间戳计算，
 * 页面从后台恢复时立即重算，不依赖 setInterval 的累计次数。
 */
export function useTimerRuntime(): void {
  const scopeId = useUserStore((state) => state.scopeId)
  const hydrate = useTimerStore((state) => state.hydrate)
  const tick = useTimerStore((state) => state.tick)
  const complete = useTimerStore((state) => state.complete)

  useEffect(() => {
    if (scopeId) void hydrate()
  }, [scopeId, hydrate])

  useEffect(() => {
    const check = () => {
      tick()
      const state = useTimerStore.getState()
      if (state.snapshot && isFinished(state.snapshot)) state.complete()
    }

    const intervalId = window.setInterval(check, 500)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    check()

    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [tick, complete])
}
