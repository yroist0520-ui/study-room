import { motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { ErrorBoundary, LoadingFallback } from '@/components/common'
import { AppShell } from '@/components/layout'
import { GuardNoticeToast } from '@/features/guard/components/GuardNoticeToast'
import {
  useAppBootstrap,
  useAudioPreferences,
  useAuthBootstrap,
  useAuthLifecycle,
  useErrorMonitoring,
  useGuardBootstrap,
  usePwaRuntime,
  useThemePreference,
  useTimerRuntime,
} from '@/hooks'
import { useAppStore } from '@/stores'
import { AppRouter } from './router'

export function App() {
  useAppBootstrap()
  useTimerRuntime()
  useAudioPreferences()
  // 主题与减少动效：订阅内存中的偏好镜像，切换设置后立即生效。
  useThemePreference()
  useGuardBootstrap()
  useAuthBootstrap()
  // 账号生命周期：登录后迁移并同步，退出后回到游客模式。
  useAuthLifecycle()
  // PWA 运行时：Service Worker 注册、更新提示、安装引导、网络状态。
  usePwaRuntime()
  // 错误监测：运行时异常与未处理的 Promise 拒绝（不含任何隐私数据）。
  useErrorMonitoring()

  const location = useLocation()
  const isBootstrapping = useAppStore((state) => state.isBootstrapping)
  // 首页与自习室都使用全幅布局：首页有自己的导航，自习室隐藏普通导航。
  const isHomePage = location.pathname === '/'
  const isRoomPage = location.pathname.startsWith('/room/')
  const hideNavigation = isHomePage || isRoomPage
  // 场景探索页使用宽版内容区（保留侧栏导航，但突破 max-w-5xl 的窄版限制）。
  const fullBleed = isHomePage || isRoomPage || location.pathname === '/explore'
  const surfaceClassName = isHomePage
    ? 'bg-paper text-ink'
    : isRoomPage
      ? 'bg-[#111210] text-white'
      : undefined

  return (
    <ErrorBoundary>
      <AppShell
        hideNavigation={hideNavigation}
        fullBleed={fullBleed}
        surfaceClassName={surfaceClassName}
      >
        {isBootstrapping ? (
          <LoadingFallback />
        ) : (
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <AppRouter />
          </motion.div>
        )}

        {/* 监督提醒浮层：自习室内使用深色，其他页面使用浅色。 */}
        <div className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2">
          <GuardNoticeToast tone={isRoomPage ? 'dark' : 'light'} />
        </div>
      </AppShell>
    </ErrorBoundary>
  )
}
