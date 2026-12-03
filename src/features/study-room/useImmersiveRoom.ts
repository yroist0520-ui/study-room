import { useEffect } from 'react'
import { useAppStore, useAmbienceStore, useMusicStore } from '@/stores'

/**
 * 自习室页面共用：进入时开启沉浸模式（隐藏普通导航），离开时恢复。
 * 页面自身必须提供退出/显示导航的入口，避免用户无法返回。
 *
 * 离开时停止环境音与背景音乐：音频只在自习室里有意义，
 * 继续播放到其它页面既吵又属于资源泄漏。
 */
export function useImmersiveRoom() {
  const immersionMode = useAppStore((state) => state.immersionMode)
  const setImmersionMode = useAppStore((state) => state.setImmersionMode)

  useEffect(() => {
    setImmersionMode(true)
    return () => {
      setImmersionMode(false)
      // 离开自习室即停止所有音频，避免在其他页面继续播放。
      useAmbienceStore.getState().stop()
      useMusicStore.getState().stop()
    }
  }, [setImmersionMode])

  return { immersionMode, setImmersionMode }
}
