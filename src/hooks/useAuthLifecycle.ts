import { useCallback, useEffect, useRef } from 'react'
import { useAuthStore } from '@/features/auth/store/authStore'
import { getCloudAdapter } from '@/features/sync/services/cloudAdapter'
import { migrateGuestData } from '@/features/sync/services/migrationService'
import { isOffline, runSync } from '@/features/sync/services/syncEngine'
import {
  getSyncCounts,
  resumeAccountTasks,
  suspendOtherAccounts,
} from '@/features/sync/services/syncQueue'
import { useSyncStore } from '@/stores/syncStore'
import { useUserStore } from '@/stores/userStore'
import type { MigrationSummary } from '@/types/sync'

/**
 * 账号与同步的生命周期管理。
 *
 * 登录后：先把本地数据迁移到云端，再进入常规同步。
 * 退出后：停止同步任务，回到游客模式，本地数据一律保留。
 *
 * ## 作用域（scope）语义
 *
 * 所有本地读写都以「当前作用域」为界：
 * - 游客模式：作用域 = 设备游客 UUID；
 * - 登录后：作用域 = 该账号在本设备上的专属作用域。
 *
 * 因此账号 A 与账号 B 的本地数据在物理上就是两套，互不可见；
 * 迁移也只会把当前作用域的数据上传给当前账号。
 *
 * ## 挂载约束
 *
 * 本 Hook **只在 App 根节点挂载一次**。
 * 它会注册定时器与网络监听，重复挂载会导致重复同步与重复迁移。
 * 个人中心等页面若需要手动触发同步，使用 `useSyncControls`（只暴露动作，不注册副作用）。
 */

/** 自动同步间隔（毫秒）。 */
const AUTO_SYNC_INTERVAL = 60_000

export interface AuthLifecycle {
  /** 手动触发一次迁移。 */
  migrate: () => Promise<MigrationSummary | null>
  /** 手动触发一次同步。 */
  syncNow: () => Promise<void>
}

/**
 * 全局账号生命周期。只在 App 根节点调用一次。
 */
export function useAuthLifecycle(): AuthLifecycle {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const scopeId = useUserStore((state) => state.scopeId)
  const setStatus = useSyncStore((state) => state.setStatus)
  const setMigrating = useSyncStore((state) => state.setMigrating)
  const setLastSummary = useSyncStore((state) => state.setLastSummary)

  // 记录已完成迁移的账号，避免同一账号重复迁移。
  const migratedRef = useRef<string | null>(null)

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
      // 切换账号时，其他账号遗留的队列任务不得在新账号下执行。
      await suspendOtherAccounts(userId)
      // 当前账号此前被挂起的任务恢复为待执行，接上之前的进度。
      await resumeAccountTasks(userId)

      const summary = await migrateGuestData({ userId, scopeId, adapter })
      migratedRef.current = userId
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

  // 登录状态变化时触发一次迁移与同步；同一账号不重复迁移。
  useEffect(() => {
    if (!isAuthenticated || !userId || !scopeId) return
    if (migratedRef.current === userId) return
    void (async () => {
      await migrate()
      await syncNow()
    })()
  }, [isAuthenticated, userId, scopeId, migrate, syncNow])

  // 退出登录时清理同步状态，回到游客模式。
  useEffect(() => {
    if (isAuthenticated) return
    migratedRef.current = null
    useSyncStore.getState().reset()
  }, [isAuthenticated])

  // 定时同步 + 网络恢复后继续同步。
  useEffect(() => {
    if (!isAuthenticated || !userId || !scopeId) return

    const tick = () => {
      if (isOffline()) {
        useSyncStore.getState().markOffline()
        return
      }
      void runSync({ userId, scopeId })
    }

    const timer = window.setInterval(tick, AUTO_SYNC_INTERVAL)
    const handleOnline = () => {
      void (async () => {
        const counts = await getSyncCounts(userId)
        useSyncStore.getState().setCounts(counts.pending, counts.failed)
        await runSync({ userId, scopeId })
      })()
    }
    const handleOffline = () => useSyncStore.getState().markOffline()

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [isAuthenticated, userId, scopeId])

  return { migrate, syncNow }
}
