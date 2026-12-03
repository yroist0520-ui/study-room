import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowUpRight, History } from 'lucide-react'
import { getHistory, getTodayFocus } from '@/db'
import { useUserStore } from '@/stores'

export function StatisticsPage() {
  const scopeId = useUserStore((state) => state.scopeId)
  const { data: today, isLoading: loadingToday } = useQuery({
    queryKey: ['today-focus', scopeId],
    queryFn: () => getTodayFocus(scopeId),
    enabled: Boolean(scopeId),
  })
  const { data: history, isLoading: loadingHistory } = useQuery({
    queryKey: ['history', scopeId, 'all'],
    queryFn: () => getHistory(scopeId),
    enabled: Boolean(scopeId),
  })

  const completedFocus = history?.filter((entry) => entry.sessionType === 'focus' && entry.status === 'completed') ?? []
  const totalSeconds = completedFocus.reduce((sum, entry) => sum + entry.durationSeconds, 0)
  // 每日目标来自用户偏好，不在这里写死默认值。
  const goalMinutes = today?.goalMinutes ?? 0
  const progress = goalMinutes > 0 ? Math.min(100, Math.round(((today?.focusMinutes ?? 0) / goalMinutes) * 100)) : 0
  const loading = loadingToday || loadingHistory

  return (
    <div className="mx-auto w-full max-w-5xl">
      <p className="text-xs font-medium text-accent-deep">学习工具</p>
      <h1 className="mt-3 font-cn-serif text-4xl leading-tight text-ink sm:text-5xl">专注统计</h1>
      <p className="mt-4 text-sm text-muted">所有数字来自本机 IndexedDB 中的真实记录。</p>

      {loading ? (
        // 加载中给出明确占位，避免把「还没加载完」显示成「数据为 0」。
        <div className="mt-10 grid gap-5 sm:grid-cols-2" aria-busy="true" aria-live="polite">
          {[0, 1].map((index) => (
            <div key={index} className="rounded-2xl border border-line bg-card p-6 shadow-soft">
              <div className="h-12 w-32 animate-pulse rounded-lg bg-surface" />
              <p className="mt-3 text-xs text-muted">加载中…</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-card p-6 shadow-soft">
            <p className="font-editorial text-5xl leading-none text-ink">
              {today?.focusMinutes ?? 0}
              <span className="ml-2 font-ui text-xs text-muted">分钟 · 今日</span>
            </p>
            <p className="mt-3 text-xs text-muted">今日专注</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              每日目标 {goalMinutes} 分钟 · 已完成 {progress}%
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6 shadow-soft">
            <p className="font-editorial text-5xl leading-none text-ink">
              {today?.sessionsCompleted ?? 0}
              <span className="ml-2 font-ui text-xs text-muted">次 · 今日</span>
            </p>
            <p className="mt-3 text-xs text-muted">今日完成专注</p>
            <p className="mt-4 text-sm text-muted">
              累计有效专注 {Math.round(totalSeconds / 60)} 分钟 · 完成任务 {today?.tasksCompleted ?? 0} 项
            </p>
          </div>
        </div>
      )}

      {/* 学习历史是独立页面，这里提供唯一的入口。 */}
      <div className="mt-12 border-t border-line pt-6">
        <Link
          to="/study/history"
          className="press group inline-flex items-center gap-3 rounded-full bg-sage px-6 py-3 text-sm font-medium text-accent-deep transition-colors hover:bg-accent hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <History className="h-4 w-4" aria-hidden="true" />
          查看完整学习历史
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  )
}
