import { create } from 'zustand'
import type { UserPreferencesRecord } from '@/types'

/**
 * 用户偏好的内存镜像。
 *
 * 数据来源是 IndexedDB 的 userPreferences 表（每条记录对应一个数据作用域）。
 * 这里只保存最近一次加载的快照，供设置页与运行时读取；
 * 真正的持久化由 `updatePreferences` 完成。
 */

interface PreferencesState {
  preferences: UserPreferencesRecord | null
  /** 已加载数据所属的作用域；作用域变化时必须重新加载。 */
  hydratedScope: string | null
  hydrated: boolean
  setPreferences: (preferences: UserPreferencesRecord) => void
  /** 局部更新内存中的偏好（不写数据库）。 */
  patchLocal: (patch: Partial<UserPreferencesRecord>) => void
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  preferences: null,
  hydratedScope: null,
  hydrated: false,

  setPreferences: (preferences) =>
    set({ preferences, hydrated: true, hydratedScope: preferences.guestId }),

  patchLocal: (patch) =>
    set((state) => (state.preferences ? { preferences: { ...state.preferences, ...patch } } : state)),
}))
