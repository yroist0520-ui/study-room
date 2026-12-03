import { useCallback } from 'react'
import { useAuthStore } from '@/features/auth/store/authStore'
import { getCloudAdapter } from '@/features/sync/services/cloudAdapter'
import { migrateGuestData } from '@/features/sync/services/migrationService'
import { runSync } from '@/features/sync/services/syncEngine'
import { resumeAccountTasks, suspendOtherAccounts } from '@/features/sync/services/syncQueue'
import { useSyncStore } from '@/stores/syncStore'
import { useUserStore } from '@/stores/userStore'
import type { MigrationSummary } from '@/types/sync'

/**
 * 手动同步控制。
 *
 * 与 `useAuthLifecycle` 的区别：本 Hook **不注册任何副作用**（无定时器、无监听器），
 * 因此可以在任意页面安全调用，不会造成重复同步或重复迁移。
 *
 * 迁移与同步的状态统一放在 syncStore 中，
 * 因此全局生命周期触发的迁移，个人中心也能看到同一份状态。
 */

export interface SyncControls {
  /** 手动触发一次同步。 */
  syncNow: () => Promise<void>
  /** 手动触发一次游客数据迁移。 */
  migrate: () => Promise<MigrationSummary | null>
  /** 迁移是否正在进行。 */
  isMigrating: boolean
  /** 最近一次迁移摘要。 */
  lastSummary: MigrationSummary | null
}

export function useSyncControls(): SyncControls {
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const scopeId = useUserStore((state) => state.scopeId)
  const isMigrating = useSyncStore((state) => state.isMigrating)
  const lastSummary = useSyncStore((state) => state.lastSummary)
  const setStatus = useSyncStore((state) => state.setStatus)
  const setMigrating = useSyncStore((state) => state.setMigrating)
  const setLastSummary = useSyncStore((state) => state.setLastSummary)

  const syncNow = useCallback(async () => {
    if (!userId || !scopeId) return
    await runSync({ userId, scopeId })
  }, [userId, scopeId])

  const migrate = useCallback(async (): Promise<MigrationSummary | null> => {
    if (!userId || !scopeId) return null
    const adapter = getCloudAdapter()
    if (!adapter) {
      setStatus('idle', '未配置云端服务，同步已暂停')
      return null
    }

    setMigrating(true)
    setStatus('syncing', '正在把本地数据迁移到云端…')
    try {
      await suspendOtherAccounts(userId)
      await resumeAccountTasks(userId)

      const summary = await migrateGuestData({ userId, scopeId, adapter })
      setLastSummary(summary)

      if (summary.failed > 0) {
        setStatus('error', `迁移完成，但有 ${summary.failed} 项失败，可稍后重试`)
      } else {
        setStatus('success', '本地数据已迁移到云端')
      }
      return summary
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      setStatus('error', `迁移失败：${message}`)
      return null
    } finally {
      setMigrating(false)
    }
  }, [userId, scopeId, setStatus, setMigrating, setLastSummary])

  return { syncNow, migrate, isMigrating, lastSummary }
}
