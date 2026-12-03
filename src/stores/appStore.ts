import { create } from 'zustand'
import { readUiPreference, writeUiPreference } from '@/services/storage'

interface AppState {
  isBootstrapping: boolean
  /** 沉浸模式下 AppShell 隐藏普通导航；仅自习室路由会使用 */
  immersionMode: boolean
  desktopNavCollapsed: boolean
  globalError: string | null
  setBootstrapping: (value: boolean) => void
  setImmersionMode: (value: boolean) => void
  toggleDesktopNav: () => void
  setGlobalError: (message: string | null) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  isBootstrapping: true,
  immersionMode: false,
  desktopNavCollapsed: readUiPreference('desktopNavCollapsed', false),
  globalError: null,

  setBootstrapping: (isBootstrapping) => set({ isBootstrapping }),
  setImmersionMode: (immersionMode) => set({ immersionMode }),

  toggleDesktopNav: () => {
    const next = !get().desktopNavCollapsed
    writeUiPreference('desktopNavCollapsed', next)
    set({ desktopNavCollapsed: next })
  },

  setGlobalError: (globalError) => set({ globalError }),
}))
