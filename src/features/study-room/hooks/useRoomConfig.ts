import { useCallback, useEffect } from 'react'
import { getRoomConfig, updateRoomConfig, type RoomConfigPatch } from '@/db'
import { useRoomStore, useUserStore } from '@/stores'

/**
 * 房间配置同步：IndexedDB 是数据源，Zustand 只保存当前会话状态。
 * 更新时先 optimistic 更新 Store，再写入数据库；失败时回滚。
 */
export function useRoomConfig(roomId: string | undefined) {
  const scopeId = useUserStore((state) => state.scopeId)
  const hydrate = useRoomStore((state) => state.hydrate)
  const setLoadState = useRoomStore((state) => state.setLoadState)

  useEffect(() => {
    if (!roomId || !scopeId) return
    let cancelled = false
    setLoadState('loading')

    void getRoomConfig(scopeId, roomId)
      .then((config) => {
        if (cancelled) return
        hydrate(config)
      })
      .catch(() => {
        if (!cancelled) hydrate(null)
      })

    return () => {
      cancelled = true
    }
  }, [roomId, scopeId, hydrate, setLoadState])

  const update = useCallback(
    async (patch: RoomConfigPatch) => {
      if (!roomId || !scopeId) return
      const store = useRoomStore.getState()
      const previous = store.config
      store.patchConfig(patch)
      try {
        await updateRoomConfig(scopeId, roomId, patch)
      } catch {
        if (previous) store.setConfig(previous)
      }
    },
    [scopeId, roomId],
  )

  return { update }
}
