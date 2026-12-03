import { create } from 'zustand'
import type { MediaMode, Perspective, RoomConfigRecord, RoomStatus } from '@/types'

export type RoomPanelId = 'timer' | 'tasks' | 'ambience' | 'music' | 'companions' | 'guard' | 'settings' | null
export type RoomLoadState = 'idle' | 'loading' | 'ready' | 'error'

interface RoomState {
  roomId: string | null
  currentSceneId: string | null
  perspective: Perspective
  mediaMode: MediaMode
  /** 场景视频是否出声；随房间配置持久化，刷新后恢复。 */
  soundEnabled: boolean
  ambienceId: string | null
  musicId: string | null
  companionIds: string[]
  companionEditing: boolean
  activePanel: RoomPanelId
  loadState: RoomLoadState
  config: RoomConfigRecord | null
  status: RoomStatus

  hydrate: (config: RoomConfigRecord | null) => void
  setRoomId: (roomId: string | null) => void
  setScene: (sceneId: string | null) => void
  setActiveRoom: (roomId: string | null) => void
  setPerspective: (perspective: Perspective) => void
  setMediaMode: (mediaMode: MediaMode) => void
  setSoundEnabled: (soundEnabled: boolean) => void
  setAmbience: (ambienceId: string | null) => void
  setMusic: (musicId: string | null) => void
  setCompanions: (companionIds: string[]) => void
  setCompanionEditing: (value: boolean) => void
  setActivePanel: (panel: RoomPanelId) => void
  setLoadState: (loadState: RoomLoadState) => void
  setConfig: (config: RoomConfigRecord | null) => void
  patchConfig: (patch: Partial<RoomConfigRecord>) => void
  setStatus: (status: RoomStatus) => void
  reset: () => void
}

const initialState = {
  roomId: null,
  currentSceneId: null,
  perspective: 'first' as Perspective,
  mediaMode: 'image' as MediaMode,
  soundEnabled: true,
  ambienceId: null,
  musicId: null,
  companionIds: [] as string[],
  companionEditing: false,
  activePanel: null as RoomPanelId,
  loadState: 'idle' as RoomLoadState,
  config: null,
  status: 'idle' as RoomStatus,
}

function fieldsFromConfig(config: RoomConfigRecord) {
  return {
    roomId: config.id,
    currentSceneId: config.sceneId,
    perspective: config.perspective,
    mediaMode: config.mediaMode,
    soundEnabled: config.soundEnabled ?? true,
    ambienceId: config.ambienceId,
    musicId: config.musicId,
    companionIds: config.companionIds,
    config,
  }
}

export const useRoomStore = create<RoomState>((set) => ({
  ...initialState,

  hydrate: (config) =>
    set(config ? { ...fieldsFromConfig(config), loadState: 'ready' } : { loadState: 'error' }),

  setRoomId: (roomId) => set({ roomId }),
  setScene: (currentSceneId) => set({ currentSceneId }),
  setActiveRoom: (activeRoomId) => set({ roomId: activeRoomId }),

  setPerspective: (perspective) =>
    set((state) => ({
      perspective,
      config: state.config ? { ...state.config, perspective, updatedAt: Date.now() } : state.config,
    })),

  setMediaMode: (mediaMode) =>
    set((state) => ({
      mediaMode,
      config: state.config ? { ...state.config, mediaMode, updatedAt: Date.now() } : state.config,
    })),

  setSoundEnabled: (soundEnabled) =>
    set((state) => ({
      soundEnabled,
      config: state.config ? { ...state.config, soundEnabled, updatedAt: Date.now() } : state.config,
    })),

  setAmbience: (ambienceId) =>
    set((state) => ({
      ambienceId,
      config: state.config ? { ...state.config, ambienceId, updatedAt: Date.now() } : state.config,
    })),

  setMusic: (musicId) =>
    set((state) => ({
      musicId,
      config: state.config ? { ...state.config, musicId, updatedAt: Date.now() } : state.config,
    })),

  setCompanions: (companionIds) =>
    set((state) => ({
      companionIds,
      config: state.config ? { ...state.config, companionIds, updatedAt: Date.now() } : state.config,
    })),

  setCompanionEditing: (companionEditing) => set({ companionEditing }),
  setActivePanel: (activePanel) => set({ activePanel }),
  setLoadState: (loadState) => set({ loadState }),
  setConfig: (config) => set(config ? fieldsFromConfig(config) : { config: null }),

  patchConfig: (patch) =>
    set((state) => {
      if (!state.config) return state
      const config = { ...state.config, ...patch, updatedAt: Date.now() }
      return fieldsFromConfig(config)
    }),

  setStatus: (status) => set({ status }),
  reset: () => set(initialState),
}))
