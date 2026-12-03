import { useEffect } from 'react'
import { getPreferences } from '@/db'
import { openDatabase } from '@/services/database'
import { useAppStore, usePreferencesStore, useUserStore } from '@/stores'
import { toErrorMessage } from '@/utils/result'

/**
 * 应用启动流程：打开 IndexedDB 并确保当前游客的偏好记录存在。
 * 同时维护全局 bootstrapping 与错误状态，供后续阶段的 Suspense / 错误提示复用。
 */
export function useAppBootstrap(): void {
  const scopeId = useUserStore((state) => state.scopeId)
  const setBootstrapping = useAppStore((state) => state.setBootstrapping)
  const setGlobalError = useAppStore((state) => state.setGlobalError)
  const setPreferences = usePreferencesStore((state) => state.setPreferences)

  useEffect(() => {
    if (!scopeId) return

    let cancelled = false
    setBootstrapping(true)

    void (async () => {
      try {
        await openDatabase()
        const preferences = await getPreferences(scopeId)
        // 把偏好放进内存镜像，主题/减少动效等运行时设置立即生效。
        if (!cancelled) setPreferences(preferences)
        if (!cancelled) setGlobalError(null)
      } catch (error) {
        if (!cancelled) setGlobalError(`本地数据库初始化失败：${toErrorMessage(error)}`)
      } finally {
        if (!cancelled) setBootstrapping(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [scopeId, setBootstrapping, setGlobalError, setPreferences])
}
