import { create } from 'zustand'
import { updatePreferences } from '@/db'
import { audioManager } from '@/services/audio/audioManager'
import { findTrack, musicTracks } from '@/services/audio/assets'
import { useUserStore } from './userStore'

interface MusicState {
  selectedId: string | null
  volume: number
  playing: boolean
  hydrated: boolean
  /** 已加载数据所属的作用域；作用域变化时必须重新加载。 */
  hydratedScope: string | null
  /** scopeId 为本次加载的数据作用域，用于账号切换时判断是否需要重新加载。 */
  hydrate: (selectedId: string | null, volume: number, scopeId: string) => void
  select: (id: string | null) => void
  toggle: () => Promise<void>
  next: () => void
  previous: () => void
  setVolume: (volume: number) => void
  stop: () => void
}

function persist(patch: { musicId?: string | null; musicVolume?: number }): void {
  const scopeId = useUserStore.getState().scopeId
  if (scopeId) void updatePreferences(scopeId, patch)
}

export const useMusicStore = create<MusicState>((set, get) => ({
  selectedId: null,
  volume: 0.45,
  playing: false,
  hydrated: false,
  hydratedScope: null,

  hydrate: (selectedId, volume, scopeId) => {
    const normalizedVolume = Math.max(0, Math.min(1, volume || 0.45))
    audioManager.setMusic(findTrack(musicTracks, selectedId), normalizedVolume)
    set({
      selectedId,
      volume: normalizedVolume,
      playing: false,
      hydrated: true,
      hydratedScope: scopeId,
    })
  },

  select: (id) => {
    const track = findTrack(musicTracks, id)
    // 记住切换前的播放意图：若原本在播，切换后要自动续播；
    // 若原本没播，切换后也只停留在「已选中」，由用户点击播放。
    const wasPlaying = get().playing
    audioManager.setMusic(track, get().volume)
    set({ selectedId: id, playing: wasPlaying && Boolean(track) })
    persist({ musicId: id })
    if (wasPlaying && track) {
      void audioManager.playMusic().then((ok) => set({ playing: ok }))
    }
  },

  toggle: async () => {
    const { playing, selectedId } = get()
    const track = findTrack(musicTracks, selectedId)
    if (!track || track.status !== 'ready') {
      set({ playing: false })
      return
    }
    if (playing) {
      audioManager.pauseMusic()
      set({ playing: false })
      return
    }
    const ok = await audioManager.playMusic()
    set({ playing: ok })
  },

  next: () => {
    const index = musicTracks.findIndex((track) => track.id === get().selectedId)
    get().select(musicTracks[(index + 1) % musicTracks.length]!.id)
  },

  previous: () => {
    const index = musicTracks.findIndex((track) => track.id === get().selectedId)
    get().select(musicTracks[(index - 1 + musicTracks.length) % musicTracks.length]!.id)
  },

  setVolume: (volume) => {
    const normalized = Math.max(0, Math.min(1, volume))
    audioManager.setMusicVolume(normalized)
    set({ volume: normalized })
    persist({ musicVolume: normalized })
  },

  stop: () => {
    audioManager.pauseMusic()
    set({ playing: false })
  },
}))
