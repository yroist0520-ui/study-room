import { create } from 'zustand'

/**
 * PWA 与网络状态。
 *
 * 网络三态：
 * - ONLINE：网络可用
 * - OFFLINE：确认断网（navigator.onLine === false）
 * - RECONNECTING：从断网恢复、正在重新连接并尝试同步
 *
 * 安装状态与浏览器能力分开记录：
 * iOS Safari 不支持 beforeinstallprompt，也没有可靠的方式判断
 * 「已添加到主屏幕」以外的状态，因此用 display-mode 探测 standalone，
 * 并把 iOS 单独标记为「手动引导」路径。
 */

export type NetworkStatus = 'ONLINE' | 'OFFLINE' | 'RECONNECTING'

/** 浏览器是否支持 beforeinstallprompt（Chromium 系）。 */
export type InstallCapability = 'native-prompt' | 'ios-manual' | 'unavailable'

/** 安装来源的细分信息，供界面给出针对性引导。 */
export interface InstallState {
  /** 是否已经以独立应用方式运行（standalone）。 */
  isStandalone: boolean
  /** 浏览器提供的安装能力。 */
  capability: InstallCapability
  /** 是否检测到 iOS（iPhone / iPad）。 */
  isIos: boolean
  /** 是否已经触发过安装（安装完成后由 beforeinstallprompt 的 outcome 回报）。 */
  hasInstalled: boolean
}

interface PwaState {
  networkStatus: NetworkStatus
  isOnline: boolean
  /** 是否处于离线模式（networkStatus !== 'ONLINE'）。 */
  isOffline: boolean
  install: InstallState
  /** Service Worker 是否已激活并接管页面。 */
  isServiceWorkerReady: boolean
  /** 是否有新版本等待用户确认更新。 */
  hasUpdateAvailable: boolean
  /** 缓存占用统计（条目数）。 */
  cacheUsage: { name: string; entries: number }[]

  setNetworkStatus: (status: NetworkStatus) => void
  setServiceWorkerReady: (ready: boolean) => void
  setUpdateAvailable: (available: boolean) => void
  setInstallState: (patch: Partial<InstallState>) => void
  setCacheUsage: (usage: { name: string; entries: number }[]) => void
}

/** 判断是否运行在独立应用（standalone）模式。 */
export function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false
  // iOS Safari 从 16.4 起支持 standalone display-mode 查询。
  const iosStandalone = (
    window.navigator as Navigator & { standalone?: boolean }
  ).standalone
  if (iosStandalone === true) return true
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches
  )
}

/** 判断 iPadOS 伪装成 Mac 的情况（iPadOS 13+ 的 UA 与 Mac 相同，靠触摸点数区分）。 */
function isIpadOsUa(ua: string, maxTouchPoints: number): boolean {
  return /Macintosh/.test(ua) && maxTouchPoints > 1
}

/** 判断是否 iOS / iPadOS（含 iPadOS 伪装成 Mac 的情况）。 */
export function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const isIosUa = /iPad|iPhone|iPod/.test(ua)
  return isIosUa || isIpadOsUa(ua, navigator.maxTouchPoints)
}

/**
 * 判断浏览器是否支持 beforeinstallprompt。
 *
 * 顺序很重要：**先判断 iOS**。
 * iOS 上的所有浏览器（Safari、Chrome、Firefox）都基于 WebKit，
 * 都不支持 beforeinstallprompt；而 Chromium 内核的 window 上
 * 始终存在 `onbeforeinstallprompt` 属性 —— 如果先判断它，
 * 在 iOS 设备上会错误地显示「原生安装按钮」，点了没有反应。
 */
export function detectInstallCapability(): InstallCapability {
  if (typeof window === 'undefined') return 'unavailable'
  if (detectIos()) return 'ios-manual'
  if ('onbeforeinstallprompt' in window) return 'native-prompt'
  return 'unavailable'
}

export const usePwaStore = create<PwaState>((set) => ({
  networkStatus: typeof navigator !== 'undefined' && navigator.onLine === false ? 'OFFLINE' : 'ONLINE',
  isOnline: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  isOffline: typeof navigator !== 'undefined' && navigator.onLine === false,
  install: {
    isStandalone: detectStandalone(),
    capability: detectInstallCapability(),
    isIos: detectIos(),
    hasInstalled: false,
  },
  isServiceWorkerReady: false,
  hasUpdateAvailable: false,
  cacheUsage: [],

  setNetworkStatus: (networkStatus) =>
    set({
      networkStatus,
      isOnline: networkStatus !== 'OFFLINE',
      isOffline: networkStatus === 'OFFLINE',
    }),
  setServiceWorkerReady: (isServiceWorkerReady) => set({ isServiceWorkerReady }),
  setUpdateAvailable: (hasUpdateAvailable) => set({ hasUpdateAvailable }),
  setInstallState: (patch) => set((state) => ({ install: { ...state.install, ...patch } })),
  setCacheUsage: (cacheUsage) => set({ cacheUsage }),
}))
