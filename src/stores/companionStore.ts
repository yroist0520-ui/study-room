import { create } from 'zustand'
import {
  addCompanionConfig,
  getCompanionConfigs,
  getCompanions,
  removeCompanionConfig,
  updateCompanionConfig,
  type CompanionConfigPatch,
} from '@/db'
import type { Companion, CompanionConfig } from '@/types'
import { useRoomStore } from './roomStore'
import { useUserStore } from './userStore'

interface CompanionState {
  catalog: Companion[]
  configs: CompanionConfig[]
  hydrated: boolean
  /** 已加载数据所属的作用域；作用域变化时必须重新加载。 */
  hydratedScope: string | null
  hydrate: () => Promise<void>
  reload: () => Promise<void>
  add: (companionId: string, roomId?: string | null) => Promise<void>
  remove: (id: string) => Promise<void>
  update: (id: string, patch: CompanionConfigPatch) => void
  /** 拖动时只更新内存，松手后再持久化，避免高频写库 */
  move: (id: string, positionX: number, positionY: number) => void
  /**
   * 提交一次拖动结果：更新内存状态并持久化。
   * 拖动过程中不再逐帧写状态，避免高频重渲染（见 CompanionRenderer 的命令式拖动）。
   */
  commitPosition: (id: string, positionX: number, positionY: number) => void
  commitMove: (id: string) => void
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const useCompanionStore = create<CompanionState>((set, get) => ({
  catalog: [],
  configs: [],
  hydrated: false,
  hydratedScope: null,

  hydrate: async () => {
    const scopeId = useUserStore.getState().scopeId
    // 作用域变化（切换账号）时必须重新读取，否则会残留上一个账号的人物配置。
    if (get().hydrated && get().hydratedScope === scopeId) return
    await get().reload()
  },

  reload: async () => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    const roomId = useRoomStore.getState().roomId
    const [catalog, configs] = await Promise.all([getCompanions(), getCompanionConfigs(scopeId, roomId)])
    set({ catalog, configs, hydrated: true, hydratedScope: scopeId })
  },

  add: async (companionId, roomId) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    const targetRoom = roomId === undefined ? useRoomStore.getState().roomId : roomId
    await addCompanionConfig(scopeId, companionId, targetRoom)
    const configs = await getCompanionConfigs(scopeId, useRoomStore.getState().roomId)
    set({ configs })
  },

  remove: async (id) => {
    const scopeId = useUserStore.getState().scopeId
    if (!scopeId) return
    await removeCompanionConfig(scopeId, id)
    set({ configs: get().configs.filter((config) => config.id !== id) })
  },

  update: (id, patch) => {
    const scopeId = useUserStore.getState().scopeId
    const configs = get().configs.map((config) => (config.id === id ? { ...config, ...patch, updatedAt: Date.now() } : config))
    set({ configs })
    if (scopeId) void updateCompanionConfig(scopeId, id, patch)
  },

  move: (id, positionX, positionY) => {
    set({
      configs: get().configs.map((config) =>
        config.id === id
          ? { ...config, positionX: clamp(positionX, 0.05, 0.95), positionY: clamp(positionY, 0.08, 0.92) }
          : config,
      ),
    })
  },

  commitPosition: (id, positionX, positionY) => {
    const scopeId = useUserStore.getState().scopeId
    const clampedX = clamp(positionX, 0.05, 0.95)
    const clampedY = clamp(positionY, 0.08, 0.92)
    set({
      configs: get().configs.map((config) =>
        config.id === id ? { ...config, positionX: clampedX, positionY: clampedY } : config,
      ),
    })
    if (scopeId) void updateCompanionConfig(scopeId, id, { positionX: clampedX, positionY: clampedY })
  },

  commitMove: (id) => {
    const scopeId = useUserStore.getState().scopeId
    const config = get().configs.find((item) => item.id === id)
    if (!scopeId || !config) return
    void updateCompanionConfig(scopeId, id, { positionX: config.positionX, positionY: config.positionY })
  },
}))
