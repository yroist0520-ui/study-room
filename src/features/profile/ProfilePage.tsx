import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CloudOff, LogOut, RefreshCw, ShieldCheck, UserRound } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/authStore'
import {
  checkSupabaseConnection,
  isSupabaseConfigured,
  type SupabaseConnectionStatus,
} from '@/features/auth/services/supabaseClient'
import { getCloudAdapter } from '@/features/sync/services/cloudAdapter'
import { getSyncCounts, resetFailedSyncTasks } from '@/features/sync/services/syncQueue'
import { InstallPromptCard } from '@/features/pwa/components/InstallPromptCard'
import { NetworkStatusBadge } from '@/features/pwa/components/NetworkStatusBadge'
import { useSyncControls } from '@/hooks/useSyncControls'
import { formatBuildTime, getBuildInfo } from '@/services/monitoring/buildInfo'
import { useSyncStore } from '@/stores/syncStore'
import { useUserStore } from '@/stores/userStore'
import { countLocalRecords } from '@/features/sync/services/migrationService'

/** 同步状态对应的展示文案与颜色。 */
const STATUS_META: Record<
  string,
  { label: string; className: string; description: string }
> = {
  idle: {
    label: 'Idle',
    className: 'text-muted',
    description: '当前没有需要同步的改动。',
  },
  syncing: {
    label: 'Syncing',
    className: 'text-amber-600',
    description: '正在与云端交换数据…',
  },
  success: {
    label: 'Synced',
    className: 'text-emerald-600',
    description: '云端已确认最新状态。',
  },
  error: {
    label: 'Sync failed',
    className: 'text-red-600',
    description: '同步失败，数据仍安全保存在本地。',
  },
  offline: {
    label: 'Offline',
    className: 'text-muted',
    description: '当前离线，改动已排队等待网络恢复。',
  },
}

/** 格式化最后同步时间。 */
function formatTime(timestamp: number | null): string {
  if (!timestamp) return '尚未同步'
  const date = new Date(timestamp)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * 个人中心。
 *
 * 未登录时展示游客模式；已登录时展示账号信息、同步状态与退出入口。
 * 同步状态只依据云端真实确认结果展示，不因本地点击就显示 Synced。
 */
export function ProfilePage() {
  const scopeId = useUserStore((state) => state.scopeId)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const isLoading = useAuthStore((state) => state.isLoading)
  const signOut = useAuthStore((state) => state.signOut)

  const syncStatus = useSyncStore((state) => state.status)
  const lastSyncedAt = useSyncStore((state) => state.lastSyncedAt)
  const pendingCount = useSyncStore((state) => state.pendingCount)
  const failedCount = useSyncStore((state) => state.failedCount)
  const lastError = useSyncStore((state) => state.lastError)

  const { syncNow, migrate, isMigrating } = useSyncControls()

  const buildInfo = useMemo(() => getBuildInfo(), [])
  const [connection, setConnection] = useState<SupabaseConnectionStatus>('checking')
  const [connectionMessage, setConnectionMessage] = useState<string | null>(null)
  const [localCount, setLocalCount] = useState<number | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  // 连接状态检测：真实发起一次请求。
  useEffect(() => {
    let cancelled = false
    void checkSupabaseConnection().then((result) => {
      if (cancelled) return
      setConnection(result.status)
      setConnectionMessage(result.message)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // 本地数据统计。
  useEffect(() => {
    if (!scopeId) return
    let cancelled = false
    void countLocalRecords(scopeId).then((count) => {
      if (!cancelled) setLocalCount(count)
    })
    return () => {
      cancelled = true
    }
  }, [scopeId, isAuthenticated])

  // 同步计数刷新。
  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    void getSyncCounts(user.id).then((counts) => {
      if (cancelled) return
      useSyncStore.getState().setCounts(counts.pending, counts.failed)
    })
    return () => {
      cancelled = true
    }
  }, [user?.id, syncStatus])

  const statusMeta = STATUS_META[syncStatus] ?? STATUS_META.idle!
  const configured = isSupabaseConfigured()
  const adapterAvailable = getCloudAdapter() !== null

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  const handleRetry = async () => {
    if (user?.id) await resetFailedSyncTasks(user.id)
    await syncNow()
  }

  // 登录状态尚未初始化完成时，先显示加载态，避免把已登录用户误判为游客。
  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Account</p>
        <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">Your space.</h1>
        <p className="mt-6 text-sm text-muted">正在恢复登录状态…</p>
      </div>
    )
  }

  // ------------------------------------------------------------ 未登录
  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Account</p>
        <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">Guest Mode</h1>
        <p className="mt-4 font-editorial text-xl italic text-ink">Your focus, kept on this device.</p>

        <div className="mt-10 space-y-6">
          <section className="border border-line bg-card p-6 sm:p-8">
            <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">当前身份</h2>
            <p className="mt-3 font-editorial text-3xl text-ink">游客</p>
            <p className="mt-2 text-sm text-muted">
              游客标识 <span className="font-mono text-xs text-ink">{scopeId.slice(0, 8)}</span>
              <span className="ml-1 text-xs">（用于区分本机数据）</span>
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper transition-colors hover:bg-transparent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                登录
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[44px] items-center border border-ink px-5 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                注册
              </Link>
            </div>
          </section>

          <section className="border border-line bg-card p-6 sm:p-8">
            <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">本地数据</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              你的学习记录、任务、房间配置与监督官设置都保存在这台设备的浏览器里，
              不会上传到任何服务器。
              {localCount !== null && (
                <>
                  <span className="mt-3 block text-ink">
                    当前共 {localCount} 条本地记录。
                  </span>
                </>
              )}
            </p>
            <p className="mt-4 text-sm leading-6 text-muted">
              登录账号后，这些数据会自动迁移到云端，并可以在其他设备上继续使用。
            </p>
          </section>

          {!configured && (
            <section className="border border-line bg-surface p-6 sm:p-8">
              <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">云端服务</h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                尚未配置 Supabase 环境变量，账号功能暂不可用。
                应用仍以完整的游客模式运行，不会伪造连接状态。
              </p>
            </section>
          )}

          <section className="border border-line bg-card p-6 sm:p-8">
            <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">离线与安装</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              离线时依然可以创建任务、使用番茄钟、查看本地学习记录，
              所有操作先保存到这台设备，联网后自动同步。
            </p>
            <div className="mt-4">
              <NetworkStatusBadge showHint />
            </div>
            <InstallPromptCard className="mt-6" />
          </section>
        </div>
      </div>
    )
  }

  // ------------------------------------------------------------ 已登录
  const displayName = user?.user_metadata?.display_name ?? user?.email?.split('@')[0] ?? '学习者'

  return (
    <div className="mx-auto w-full max-w-3xl">
      <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Account</p>
      <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">Your space.</h1>
      <p className="mt-4 font-editorial text-xl italic text-ink">Signed in and in sync.</p>

      <div className="mt-10 space-y-6">
        <section className="border border-line bg-card p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface">
              <UserRound className="h-5 w-5 text-muted" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-editorial text-2xl text-ink">{displayName}</p>
              <p className="mt-1 truncate text-sm text-muted">{user?.email}</p>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5 border border-line px-2 py-1">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {user?.email_confirmed_at ? '邮箱已验证' : '邮箱待验证'}
                </span>
                <span className="inline-flex items-center gap-1.5 border border-line px-2 py-1">
                  <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                  {connection === 'connected' ? '云端可用' : connection === 'checking' ? '检测中' : '云端不可用'}
                </span>
              </p>
            </div>
          </div>
        </section>

        <section className="border border-line bg-card p-6 sm:p-8">
          <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">同步状态</h2>

          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className={`font-editorial text-3xl ${statusMeta.className}`}>{statusMeta.label}</span>
            <span className="text-xs text-muted">最后同步：{formatTime(lastSyncedAt)}</span>
          </div>

          <p className="mt-2 text-sm leading-6 text-muted">{statusMeta.description}</p>

          {(pendingCount > 0 || failedCount > 0) && (
            <p className="mt-2 text-sm text-muted">
              待同步 {pendingCount} 项
              {failedCount > 0 && ` · 失败 ${failedCount} 项`}
            </p>
          )}

          {lastError && (
            <p role="alert" className="mt-3 border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800">
              {lastError}
            </p>
          )}

          {connectionMessage && connection !== 'connected' && (
            <p className="mt-3 border border-line bg-surface p-3 text-xs leading-5 text-muted">
              {connectionMessage}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={!adapterAvailable}
              className="inline-flex min-h-[44px] items-center gap-2 border border-ink px-4 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              立即同步
            </button>
            {failedCount > 0 && (
              <button
                type="button"
                onClick={() => void handleRetry()}
                disabled={!adapterAvailable}
                className="inline-flex min-h-[44px] items-center gap-2 border border-red-300 px-4 text-[11px] uppercase tracking-[0.16em] text-red-700 transition-colors hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                重试失败项
              </button>
            )}
            <button
              type="button"
              onClick={() => void migrate()}
              disabled={!adapterAvailable || isMigrating}
              className="inline-flex min-h-[44px] items-center gap-2 border border-line px-4 text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:border-ink hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {isMigrating ? '迁移中…' : '重新迁移本地数据'}
            </button>
          </div>
        </section>

        <section className="border border-line bg-card p-6 sm:p-8">
          <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">本地数据</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            {localCount !== null ? `这台设备上共保留 ${localCount} 条记录。` : '正在统计本地记录…'}
            退出账号不会删除这些数据，重新登录同一账号后会再次同步回来。
          </p>
        </section>

        <section className="border border-line bg-card p-6 sm:p-8">
          <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">离线与安装</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            离线时依然可以创建任务、使用番茄钟、查看本地学习记录，
            所有操作先保存到这台设备，联网后自动同步。
          </p>
          <div className="mt-4">
            <NetworkStatusBadge showHint />
          </div>
          <InstallPromptCard className="mt-6" />
        </section>

        <section className="border border-line bg-card p-6 sm:p-8">
          <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">版本信息</h2>
          <dl className="mt-4 grid gap-2 text-xs text-muted sm:grid-cols-2">
            <div className="flex gap-2">
              <dt className="shrink-0">版本</dt>
              <dd className="text-ink">v{buildInfo.version}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">提交</dt>
              <dd className="font-mono text-ink">{buildInfo.commit}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">分支</dt>
              <dd className="text-ink">{buildInfo.branch}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="shrink-0">构建时间</dt>
              <dd className="text-ink">{formatBuildTime(buildInfo.builtAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="border border-line bg-card p-6 sm:p-8">
          <h2 className="text-[10px] uppercase tracking-[0.22em] text-muted">账号</h2>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 border border-ink px-5 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? '退出中…' : '退出登录'}
          </button>
          <p className="mt-3 text-xs leading-5 text-muted">
            退出后回到游客模式，本地学习数据保持不变。
          </p>
        </section>
      </div>
    </div>
  )
}
