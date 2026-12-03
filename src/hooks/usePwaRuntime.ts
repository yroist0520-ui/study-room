import { useCallback, useEffect, useRef, useState } from 'react'
import { usePwaStore } from '@/stores/pwaStore'
import { BASE_PATH, withBase } from '@/config/basePath'

/**
 * PWA 运行时：Service Worker 注册、更新提示、安装引导、网络状态。
 *
 * 设计要点：
 * - Service Worker 采用 `prompt` 更新策略：新版本准备好后不自动接管，
 *   而是通知前端，由用户确认后再激活，避免打断正在进行的学习。
 * - 网络状态用 ONLINE / OFFLINE / RECONNECTING 三态，
 *   从断网恢复后先进入 RECONNECTING，由同步模块确认后再回到 ONLINE。
 * - 安装提示完全由用户主动点击触发，不做自动弹出。
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null

/** 供 UI 调用的安装动作：返回用户是否接受了安装。 */
export async function triggerInstall(): Promise<boolean> {
  if (!deferredPrompt) return false
  const prompt = deferredPrompt
  deferredPrompt = null
  try {
    await prompt.prompt()
    const choice = await prompt.userChoice
    return choice.outcome === 'accepted'
  } catch {
    return false
  }
}

/** 当前是否具备「可由浏览器直接弹出安装框」的能力。 */
export function hasDeferredInstallPrompt(): boolean {
  return deferredPrompt !== null
}

/**
 * 注册 Service Worker 并处理更新。
 * 在开发环境下 Vite 的 PWA 插件也会注入注册代码，这里做幂等保护。
 */
export function usePwaRuntime(): void {
  const setNetworkStatus = usePwaStore((state) => state.setNetworkStatus)
  const setServiceWorkerReady = usePwaStore((state) => state.setServiceWorkerReady)
  const setUpdateAvailable = usePwaStore((state) => state.setUpdateAvailable)
  const setCacheUsage = usePwaStore((state) => state.setCacheUsage)
  const networkStatus = usePwaStore((state) => state.networkStatus)

  // 从 OFFLINE 恢复时先标记 RECONNECTING，等一次成功的连接确认后再回到 ONLINE。
  const reconnectTimer = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    // ---- 网络状态 ----
    const handleOnline = () => {
      setNetworkStatus('RECONNECTING')
      if (reconnectTimer.current !== null) window.clearTimeout(reconnectTimer.current)
      // 给云端连接留出时间；若 3 秒内仍未确认在线，视为恢复成功。
      reconnectTimer.current = window.setTimeout(() => {
        setNetworkStatus('ONLINE')
      }, 3000)
    }
    const handleOffline = () => setNetworkStatus('OFFLINE')

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      if (reconnectTimer.current !== null) window.clearTimeout(reconnectTimer.current)
    }
  }, [setNetworkStatus])

  // RECONNECTING 状态下若浏览器确认在线，直接回到 ONLINE。
  useEffect(() => {
    if (networkStatus !== 'RECONNECTING') return
    if (typeof navigator === 'undefined' || navigator.onLine === false) return
    const timer = window.setTimeout(() => setNetworkStatus('ONLINE'), 400)
    return () => window.clearTimeout(timer)
  }, [networkStatus, setNetworkStatus])

  // ---- Service Worker ----
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    // 仅在生产构建注册。开发环境不注册，避免 HMR 与缓存语义冲突。
    if (!import.meta.env.PROD) return

    let cancelled = false

    const register = async () => {
      try {
        // 注册路径与 scope 都跟随部署基路径：
        // 部署在子路径（如 /study-room/）时，写死 '/sw.js' 会注册到错误的 scope。
        const registration = await navigator.serviceWorker.register(withBase('sw.js'), {
          type: 'classic',
          scope: BASE_PATH,
        })
        if (cancelled) return

        setServiceWorkerReady(true)

        // 已有等待中的更新（首次加载时可能已经下载好新版本）。
        if (registration.waiting) {
          setUpdateAvailable(true)
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing
          if (!installing) return
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              // 已有旧版本在控制页面，且装好了新版本 → 提示用户更新。
              setUpdateAvailable(true)
            }
          })
        })
      } catch {
        // 注册失败不阻塞应用：游客模式与本地功能仍然可用。
        setServiceWorkerReady(false)
      }
    }

    void register()

    return () => {
      cancelled = true
    }
  }, [setServiceWorkerReady, setUpdateAvailable])

  // ---- 安装引导事件 ----
  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleBeforeInstallPrompt = (event: Event) => {
      // 阻止浏览器默认的迷你信息条，改由应用内 UI 主动引导。
      event.preventDefault()
      deferredPrompt = event as BeforeInstallPromptEvent
      usePwaStore.getState().setInstallState({ capability: 'native-prompt' })
    }

    const handleAppInstalled = () => {
      deferredPrompt = null
      usePwaStore.getState().setInstallState({
        hasInstalled: true,
        isStandalone: true,
        capability: 'unavailable',
      })
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  // ---- 缓存状态查询 ----
  const refreshCacheUsage = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller) return
    navigator.serviceWorker.controller.postMessage({ type: 'GET_CACHE_STATUS' })
  }, [])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; caches?: { name: string; entries: number }[] } | undefined
      if (!data || data.type !== 'CACHE_STATUS') return
      if (Array.isArray(data.caches)) setCacheUsage(data.caches)
    }
    navigator.serviceWorker?.addEventListener('message', handleMessage)
    return () => navigator.serviceWorker?.removeEventListener('message', handleMessage)
  }, [setCacheUsage])

  // 首次加载后查询一次缓存占用。
  useEffect(() => {
    const timer = window.setTimeout(refreshCacheUsage, 1500)
    return () => window.clearTimeout(timer)
  }, [refreshCacheUsage])
}

/** 应用新版本：激活等待中的 Service Worker。 */
export async function applyUpdate(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.getRegistration()
  const waiting = registration?.waiting
  if (!waiting) {
    window.location.reload()
    return
  }
  waiting.postMessage({ type: 'SKIP_WAITING' })
  // 等待新 SW 接管后刷新页面。
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => window.location.reload(),
    { once: true },
  )
}

/**
 * 当前页面是否以独立应用方式运行。
 * 用于决定是否显示「安装到主屏幕」引导。
 */
export function useIsStandalone(): boolean {
  const [standalone, setStandalone] = useState(() => usePwaStore.getState().install.isStandalone)

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)')
    const update = () => setStandalone(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return standalone
}
