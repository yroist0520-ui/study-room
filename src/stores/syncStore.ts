import { create } from 'zustand'
import type { MigrationSummary, SyncStatus } from '../types'

/**
 * 同步状态管理。
 *
 * 状态语义：
 * - idle：空闲，暂无待同步任务。
 * - syncing：正在与云端通信。
 * - success：最近一次同步被云端确认成功。
 * - error：最近一次同步失败，本地数据保持不变，等待重试。
 * - offline：浏览器离线，数据留在本地排队。
 *
 * 重要：只有收到云端真实确认后才置为 success，
 * 不能仅凭本地按钮点击就显示「已同步」。
 */

interface SyncState {
  status: SyncStatus
  lastSyncedAt: number | null
  pendingCount: number
  failedCount: number
  isSyncing: boolean
  lastError: string | null
  /** 供界面展示的简短说明 */
  message: string | null
  /** 游客数据迁移是否正在进行 */
  isMigrating: boolean
  /** 最近一次迁移摘要，供个人中心展示 */
  lastSummary: MigrationSummary | null

  setStatus: (status: SyncStatus, message?: string | null) => void
  setCounts: (pending: number, failed: number) => void
  setSyncing: (isSyncing: boolean) => void
  markSuccess: (syncedAt: number) => void
  markError: (message: string) => void
  markOffline: () => void
  setMigrating: (isMigrating: boolean) => void
  setLastSummary: (summary: MigrationSummary | null) => void
  reset: () => void
}

export const useSyncStore = create<SyncState>((set) => ({
  status: 'idle',
  lastSyncedAt: null,
  pendingCount: 0,
  failedCount: 0,
  isSyncing: false,
  lastError: null,
  message: null,
  isMigrating: false,
  lastSummary: null,

  setStatus: (status, message = null) => set({ status, message }),

  setCounts: (pending, failed) => set({ pendingCount: pending, failedCount: failed }),

  setSyncing: (isSyncing) => set({ isSyncing }),

  markSuccess: (syncedAt) =>
    set({
      status: 'success',
      lastSyncedAt: syncedAt,
      lastError: null,
      isSyncing: false,
      message: '已与云端同步',
    }),

  markError: (message) =>
    set({
      status: 'error',
      lastError: message,
      isSyncing: false,
      message,
    }),

  markOffline: () =>
    set({
      status: 'offline',
      isSyncing: false,
      message: '当前离线，改动已保留在本地',
    }),

  setMigrating: (isMigrating) => set({ isMigrating }),

  setLastSummary: (lastSummary) => set({ lastSummary }),

  reset: () =>
    set({
      status: 'idle',
      pendingCount: 0,
      failedCount: 0,
      isSyncing: false,
      lastError: null,
      message: null,
      isMigrating: false,
      lastSummary: null,
    }),
}))
