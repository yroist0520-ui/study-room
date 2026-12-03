import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronRight,
  CloudOff,
  Heart,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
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
import { useTodayFocus } from '@/features/home/hooks/useTodayFocus'
import { formatBuildTime, getBuildInfo } from '@/services/monitoring/buildInfo'
import { useSyncStore } from '@/stores/syncStore'
import { useUserStore } from '@/stores/userStore'
import { countLocalRecords } from '@/features/sync/services/migrationService'
import { getFavoriteSceneIds, getRecentSceneIds } from '@/db/scenes'
import { getHistory, getTasks } from '@/db'
import { studyScenes } from '@/features/scenes/data/studyScenes'

/** 同步状态对应的展示文案与颜色。 */
const STATUS_META: Record<
  string,
  { label: string; className: string; description: string }
> = {
  idle: {
    label: '暂无同步',
    className: 'text-muted',
    description: '当前没有需要同步的改动。',
  },
  syncing: {
    label: '同步中',
    className: 'text-amber-600',
    description: '正在与云端交换数据…',
  },
  success: {
    label: '已同步',
    className: 'text-emerald-600',
    description: '云端已确认最新状态。',
  },
  error: {
    label: '同步失败',
    className: 'text-red-600',
    description: '同步失败，数据仍安全保存在本地。',
  },
  offline: {
    label: '离线',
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

/** 通用圆角卡片区块标题。 */
function SectionCard({
  title,
  action,
  children,
  className = '',
}: {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-2xl border border-line bg-card p-6 shadow-soft sm:p-8 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-cn-serif text-lg text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** 概览小指标卡。 */
function MetricCard({
  value,
  unit,
  label,
  tone = 'sage',
}: {
  value: string | number
  unit?: string
  label: string
  tone?: 'sage' | 'cream' | 'blush' | 'mist'
}) {
  const toneBg = {
    sage: 'bg-sage text-accent-deep',
    cream: 'bg-cream text-ink',
    blush: 'bg-blush text-ink',
    mist: 'bg-mist text-ink',
  }[tone]
  return (
    <div className="rounded-xl border border-line bg-paper p-4">
      <p className="font-editorial text-3xl leading-none text-ink">
        {value}
        {unit && <span className="ml-1 font-ui text-xs text-muted">{unit}</span>}
      </p>
      <p className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] ${toneBg}`}>{label}</p>
    </div>
  )
}

/** 行式入口链接。 */
function RowLink({
  to,
  label,
  hint,
}: {
  to: string
  label: string
  hint?: string
}) {
  return (
    <Link
      to={to}
      className="group flex min-h-[52px] items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-sage/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="min-w-0">
        <span className="block text-sm text-ink">{label}</span>
        {hint && <span className="mt-0.5 block truncate text-xs text-muted">{hint}</span>}
      </span>
      <ChevronRight
        className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  )
}

/**
 * 个人中心。
 *
 * 结构：顶部个人区域 → 学习概览（真实数据）→ 我的学习 → 我的收藏 → 设置入口。
 * 未登录时展示游客模式；已登录时展示账号、同步状态与退出入口。
 * 所有统计均来自本机 IndexedDB 的真实数据，新用户显示空状态。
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

  // 学习概览：真实数据。
  const { data: today, isPending: todayPending } = useTodayFocus()
  const [favoriteNames, setFavoriteNames] = useState<string[]>([])
  const [recentCount, setRecentCount] = useState(0)
  const [taskStats, setTaskStats] = useState({ total: 0, completed: 0 })
  const [totalFocusMinutes, setTotalFocusMinutes] = useState<number | null>(null)

  // 收藏 / 最近浏览 / 任务统计。
  useEffect(() => {
    if (!scopeId) return
    let cancelled = false
    void (async () => {
      const [ids, recent, tasks] = await Promise.all([
        getFavoriteSceneIds(scopeId),
        Promise.resolve(getRecentSceneIds(scopeId)),
        getTasks(scopeId),
      ])
      if (cancelled) return
      setFavoriteNames(
        ids
          .map((id) => studyScenes.find((scene) => scene.id === id)?.name)
          .filter((name): name is string => Boolean(name)),
      )
      setRecentCount(recent.length)
      setTaskStats({
        total: tasks.length,
        completed: tasks.filter((task) => task.status === 'completed').length,
      })
    })()
    return () => {
      cancelled = true
    }
  }, [scopeId])

  // 累计专注时长：汇总全部本地学习记录。
  useEffect(() => {
    if (!scopeId) return
    let cancelled = false
    void getHistory(scopeId).then((entries) => {
      if (cancelled) return
      const seconds = entries
        .filter((entry) => entry.sessionType === 'focus')
        .reduce((sum, entry) => sum + (entry.durationSeconds ?? 0), 0)
      setTotalFocusMinutes(Math.round(seconds / 60))
    })
    return () => {
      cancelled = true
    }
  }, [scopeId])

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

  const displayName =
    user?.user_metadata?.display_name ?? user?.email?.split('@')[0] ?? '学习者'

  // 登录状态尚未初始化完成时，先显示加载态，避免把已登录用户误判为游客。
  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-xs font-medium text-accent-deep">个人中心</p>
        <h1 className="mt-3 font-cn-serif text-4xl leading-tight text-ink sm:text-5xl">你的空间</h1>
        <p className="mt-6 text-sm text-muted">正在恢复登录状态…</p>
      </div>
    )
  }

  const overviewPending = todayPending || totalFocusMinutes === null

  // ------------------------------------------------------------ 学习概览（登录/游客共用）
  const overview = (
    <SectionCard title="学习概览">
      {overviewPending ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-busy="true">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="rounded-xl border border-line bg-paper p-4">
              <div className="h-8 w-16 animate-pulse rounded-lg bg-surface" />
              <div className="mt-3 h-4 w-14 animate-pulse rounded-full bg-surface" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCard
            value={today?.focusMinutes ?? 0}
            unit="分钟"
            label="今日专注"
            tone="sage"
          />
          <MetricCard
            value={totalFocusMinutes ?? 0}
            unit="分钟"
            label="累计专注"
            tone="cream"
          />
          <MetricCard
            value={today?.sessionsCompleted ?? 0}
            unit="次"
            label="完成学习"
            tone="blush"
          />
          <MetricCard
            value={today?.goalMinutes ?? 0}
            unit="分钟"
            label="每日目标"
            tone="mist"
          />
        </div>
      )}
      {today && !today.hasActivity && (
        <p className="mt-4 rounded-xl bg-sage/60 px-4 py-3 text-sm text-accent-deep">
          还没有学习记录，开始今天的第一次专注吧。
        </p>
      )}
    </SectionCard>
  )

  // ------------------------------------------------------------ 我的学习
  const myStudy = (
    <SectionCard
      title="我的学习"
      action={
        <Link to="/study/tasks" className="text-xs text-accent-deep underline-offset-4 hover:underline">
          查看全部
        </Link>
      }
    >
      <div className="mt-2 grid gap-1 sm:grid-cols-2">
        <RowLink to="/study/tasks" label="学习任务" hint={`${taskStats.total} 个任务 · 已完成 ${taskStats.completed} 个`} />
        <RowLink to="/study/statistics" label="学习统计" hint="今日与累计的专注数据" />
        <RowLink to="/study/history" label="学习记录" hint="按日期查看每一次专注" />
        <RowLink to="/room/private" label="我的自习室" hint="进入私人自习空间" />
      </div>
      {taskStats.total === 0 && (
        <p className="mt-3 px-3 text-xs text-muted">
          给自己设定一个小目标，让每一天都有一点进步。
        </p>
      )}
    </SectionCard>
  )

  // ------------------------------------------------------------ 我的收藏
  const favorites = (
    <SectionCard
      title="我的收藏"
      action={
        <Link to="/explore" className="text-xs text-accent-deep underline-offset-4 hover:underline">
          管理收藏
        </Link>
      }
    >
      {favoriteNames.length === 0 ? (
        <p className="mt-4 rounded-xl bg-blush/60 px-4 py-3 text-sm text-ink">
          这里还没有收藏的场景，去探索一个喜欢的空间吧。
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {favoriteNames.map((name) => (
            <span
              key={name}
              className="inline-flex items-center gap-1.5 rounded-full bg-blush px-3 py-1.5 text-xs text-ink"
            >
              <Heart className="h-3 w-3 fill-[#c98f88] text-[#c98f88]" aria-hidden="true" />
              {name}
            </span>
          ))}
        </div>
      )}
      {recentCount > 0 && (
        <p className="mt-3 px-1 text-xs text-muted">最近浏览过 {recentCount} 个场景</p>
      )}
    </SectionCard>
  )

  // ------------------------------------------------------------ 顶部个人区域
  const guestTop = (
    <div className="rounded-2xl border border-line bg-gradient-to-br from-sage via-paper to-cream/70 p-6 shadow-soft sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-card shadow-soft">
          <UserRound className="h-6 w-6 text-accent-deep" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-cn-serif text-2xl text-ink sm:text-3xl">游客</p>
          <p className="mt-1 text-sm text-muted">今天也为自己留一点时间吧。</p>
          <p className="mt-2 text-xs text-muted">
            游客标识 <span className="font-mono">{scopeId.slice(0, 8)}</span>（用于区分本机数据）
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          to="/login"
          className="press inline-flex min-h-[44px] items-center rounded-full bg-accent px-6 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          登录
        </Link>
        <Link
          to="/register"
          className="press inline-flex min-h-[44px] items-center rounded-full border border-ink px-6 text-sm text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          注册
        </Link>
      </div>
    </div>
  )

  const memberTop = (
    <div className="rounded-2xl border border-line bg-gradient-to-br from-sage via-paper to-cream/70 p-6 shadow-soft sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-card shadow-soft">
          <UserRound className="h-6 w-6 text-accent-deep" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-cn-serif text-2xl text-ink sm:text-3xl">{displayName}</p>
          <p className="mt-1 truncate text-sm text-muted">{user?.email}</p>
          <p className="mt-2 text-sm text-muted">今天也为自己留一点时间吧。</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {user?.email_confirmed_at ? '邮箱已验证' : '邮箱待验证'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1">
              <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
              {connection === 'connected' ? '云端可用' : connection === 'checking' ? '检测中' : '云端不可用'}
            </span>
          </p>
        </div>
      </div>
    </div>
  )

  // ------------------------------------------------------------ 设置入口
  const settingsEntries = (
    <SectionCard title="偏好设置">
      <div className="mt-2 grid gap-1">
        <RowLink to="/settings" label="自习偏好" hint="主题、音效与提醒" />
        <RowLink to="/guard" label="监督官设置" hint="专注监督与摄像头巡查" />
        <RowLink to="/companions" label="我的陪伴人物" hint="选择陪你学习的小伙伴" />
        <RowLink to="/settings" label="音效设置" hint="白噪音、翻页声与铃声" />
        <RowLink to="/settings" label="隐私设置" hint="本地数据的保存与同步" />
      </div>
    </SectionCard>
  )

  // ------------------------------------------------------------ 未登录
  if (!isAuthenticated) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-xs font-medium text-accent-deep">个人中心</p>
        <h1 className="sr-only">个人中心</h1>
        <p className="mt-3 font-cn-serif text-3xl leading-snug text-ink sm:text-4xl">
          这里是你的专属自习空间。
        </p>
        <p className="mt-2 text-sm text-muted">
          记录每一次专注，也收藏每一段安静的时光。
        </p>

        <div className="fade-in mt-8 space-y-5">
          {guestTop}
          {overview}
          {myStudy}
          {favorites}
          {settingsEntries}

          <SectionCard title="本地数据">
            <p className="mt-3 text-sm leading-6 text-muted">
              你的学习记录、任务、房间配置与监督官设置都保存在这台设备的浏览器里，
              不会上传到任何服务器。
              {localCount !== null && <>当前共 {localCount} 条本地记录。</>}
            </p>
            <p className="mt-3 text-sm leading-6 text-muted">
              登录账号后，这些数据会自动迁移到云端，并可以在其他设备上继续使用。
            </p>
          </SectionCard>

          {!configured && (
            <SectionCard title="云端服务">
              <p className="mt-3 text-sm leading-6 text-muted">
                尚未配置 Supabase 环境变量，账号功能暂不可用。
                应用仍以完整的游客模式运行，不会伪造连接状态。
              </p>
            </SectionCard>
          )}

          <SectionCard title="离线与安装">
            <p className="mt-3 text-sm leading-6 text-muted">
              离线时依然可以创建任务、使用番茄钟、查看本地学习记录，
              所有操作先保存到这台设备，联网后自动同步。
            </p>
            <div className="mt-4">
              <NetworkStatusBadge showHint />
            </div>
            <InstallPromptCard className="mt-6" />
          </SectionCard>
        </div>
      </div>
    )
  }

  // ------------------------------------------------------------ 已登录
  return (
    <div className="mx-auto w-full max-w-3xl">
      <p className="text-xs font-medium text-accent-deep">个人中心</p>
      <h1 className="sr-only">个人中心</h1>
      <p className="mt-3 font-cn-serif text-3xl leading-snug text-ink sm:text-4xl">
        这里是你的专属自习空间。
      </p>
      <p className="mt-2 text-sm text-muted">记录每一次专注，也收藏每一段安静的时光。</p>

      <div className="fade-in mt-8 space-y-5">
        {memberTop}
        {overview}
        {myStudy}
        {favorites}
        {settingsEntries}

        <SectionCard title="同步状态">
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
            <p role="alert" className="mt-3 rounded-xl bg-blush p-3 text-xs leading-5 text-ink">
              {lastError}
            </p>
          )}

          {connectionMessage && connection !== 'connected' && (
            <p className="mt-3 rounded-xl bg-surface p-3 text-xs leading-5 text-muted">
              {connectionMessage}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={!adapterAvailable}
              className="press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              立即同步
            </button>
            {failedCount > 0 && (
              <button
                type="button"
                onClick={() => void handleRetry()}
                disabled={!adapterAvailable}
                className="press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-red-200 px-5 text-sm text-ink transition-colors hover:bg-blush focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                重试失败项
              </button>
            )}
            <button
              type="button"
              onClick={() => void migrate()}
              disabled={!adapterAvailable || isMigrating}
              className="press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-5 text-sm text-muted transition-colors hover:border-accent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {isMigrating ? '迁移中…' : '重新迁移本地数据'}
            </button>
          </div>

          <p className="mt-4 text-sm leading-6 text-muted">
            {localCount !== null ? `这台设备上共保留 ${localCount} 条记录。` : '正在统计本地记录…'}
            退出账号不会删除这些数据，重新登录同一账号后会再次同步回来。
          </p>
        </SectionCard>

        <SectionCard title="离线与安装">
          <p className="mt-3 text-sm leading-6 text-muted">
            离线时依然可以创建任务、使用番茄钟、查看本地学习记录，
            所有操作先保存到这台设备，联网后自动同步。
          </p>
          <div className="mt-4">
            <NetworkStatusBadge showHint />
          </div>
          <InstallPromptCard className="mt-6" />
        </SectionCard>

        <SectionCard title="版本信息">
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
        </SectionCard>

        <SectionCard title="账号">
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="press mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-accent hover:bg-sage focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {signingOut ? '退出中…' : '退出登录'}
          </button>
          <p className="mt-3 text-xs leading-5 text-muted">
            退出后回到游客模式，本地学习数据保持不变。
          </p>
        </SectionCard>
      </div>
    </div>
  )
}
