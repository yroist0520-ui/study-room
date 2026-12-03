import type { ReactNode } from 'react'
import { OfflineBanner } from '@/features/pwa/components/OfflineBanner'
import { UpdatePromptBar } from '@/features/pwa/components/UpdatePromptBar'
import { useAppStore } from '@/stores'
import { DesktopNav } from './DesktopNav'
import { MobileBottomNav } from './MobileBottomNav'

interface AppShellProps {
  children: ReactNode
  /** 沉浸模式下隐藏全部普通导航，为由自习室页面自行提供退出入口 */
  hideNavigation?: boolean
  /** 首页使用全幅布局，由页面自身控制内边距与最大宽度 */
  fullBleed?: boolean
  /** 页面可覆盖外壳底色；不传时保持第一阶段默认外观 */
  surfaceClassName?: string
}

/** 全局响应式布局：移动端底部导航 + 桌面端侧栏 + 内容区。 */
export function AppShell({
  children,
  hideNavigation = false,
  fullBleed = false,
  surfaceClassName,
}: AppShellProps) {
  const desktopNavCollapsed = useAppStore((state) => state.desktopNavCollapsed)
  const globalError = useAppStore((state) => state.globalError)
  const setGlobalError = useAppStore((state) => state.setGlobalError)

  return (
    <div className={`min-h-dvh ${surfaceClassName ?? 'bg-paper text-ink'}`}>
      {!hideNavigation && <DesktopNav />}

      {/*
        底部浮层栈：离线提示与新版本提示。
        使用 fixed 定位，避免撑高布局 —— 沉浸式自习室是 h-dvh 的固定高度，
        若把提示放进常规流会把控制栏顶出视口。
        底部留出 5.5rem，避开移动端底部导航与自习室控制栏。
      */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:items-end md:pb-6 md:pr-6"
      >
        <div className="pointer-events-auto w-full max-w-md">
          <OfflineBanner />
        </div>
        <div className="pointer-events-auto w-full max-w-md">
          <UpdatePromptBar />
        </div>
      </div>

      {fullBleed ? (
        // 全幅页面自行提供 main 与 footer 语义标签，避免页脚被嵌套进 main。
        // 保留桌面端侧栏的让位空间，移动端底部导航的留白由页面自身负责。
        <div
          className={`w-full ${
            hideNavigation
              ? ''
              : `pb-20 md:pb-0 ${desktopNavCollapsed ? 'md:pl-16' : 'md:pl-60'}`
          }`}
        >
          {children}
        </div>
      ) : (
        <div className={hideNavigation ? '' : `pb-20 md:pb-0 ${desktopNavCollapsed ? 'md:pl-16' : 'md:pl-60'}`}>
          <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">{children}</main>
        </div>
      )}

      {!hideNavigation && <MobileBottomNav />}

      {globalError && (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 shadow-soft"
        >
          <p>{globalError}</p>
          <button
            type="button"
            onClick={() => setGlobalError(null)}
            className="mt-2 text-xs font-medium underline underline-offset-2"
          >
            关闭
          </button>
        </div>
      )}
    </div>
  )
}
