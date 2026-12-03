import { useEffect } from 'react'
import { installErrorMonitoring } from '@/services/monitoring/errorMonitor'

/**
 * 安装全局错误监听。
 *
 * 在 App 根节点调用一次即可；监听器由模块内部管理，
 * 热更新或路由切换不会重复注册。
 */
export function useErrorMonitoring(): void {
  useEffect(() => {
    const uninstall = installErrorMonitoring()
    return uninstall
  }, [])
}
