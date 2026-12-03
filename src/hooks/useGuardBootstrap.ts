import { useEffect } from 'react'
import { onCameraPermissionChange } from '@/services/guard/cameraService'
import { useGuardStore, useUserStore } from '@/stores'

/**
 * 监督官的全局初始化：
 * - 读取本地保存的监督设置；
 * - 监听浏览器摄像头权限变化，用户撤销授权时界面立即同步。
 */
export function useGuardBootstrap(): void {
  const scopeId = useUserStore((state) => state.scopeId)
  const hydrate = useGuardStore((state) => state.hydrate)
  const refreshCameraPermission = useGuardStore((state) => state.refreshCameraPermission)

  useEffect(() => {
    if (!scopeId) return
    void hydrate()
  }, [scopeId, hydrate])

  useEffect(() => {
    const unsubscribe = onCameraPermissionChange((state) => {
      const store = useGuardStore.getState()
      if (state !== 'granted') {
        // 用户撤销授权：偏好同步失效，界面不再显示「已启用」。
        store.setCameraPreference(false)
      }
      void refreshCameraPermission()
    })
    return () => unsubscribe()
  }, [refreshCameraPermission])
}
