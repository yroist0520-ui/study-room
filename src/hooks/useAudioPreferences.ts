import { useEffect } from 'react'
import { getPreferences } from '@/db'
import { useAmbienceStore, useMusicStore, useUserStore } from '@/stores'

/** 恢复音量与上次选择，但不自动播放任何音频。 */
export function useAudioPreferences(): void {
  const scopeId = useUserStore((state) => state.scopeId)

  useEffect(() => {
    if (!scopeId) return
    // 账号切换会改变作用域，此时必须按新作用域重新加载，否则会沿用上一个账号的偏好。
    const ambience = useAmbienceStore.getState()
    const music = useMusicStore.getState()
    if (ambience.hydratedScope === scopeId && music.hydratedScope === scopeId) return
    let cancelled = false
    void getPreferences(scopeId).then((preferences) => {
      if (cancelled) return
      useAmbienceStore.getState().hydrate(preferences.ambienceId, preferences.ambienceVolume, scopeId)
      useMusicStore.getState().hydrate(preferences.musicId, preferences.musicVolume, scopeId)
    })
    return () => {
      cancelled = true
    }
  }, [scopeId])
}
