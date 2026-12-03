import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTodayFocus } from '../hooks/useTodayFocus'

interface MetricProps {
  value: string
  unit: string
  label: string
}

function Metric({ value, unit, label }: MetricProps) {
  return (
    <div className="rounded-xl border border-line bg-card p-5 shadow-soft">
      <p className="font-editorial text-4xl leading-none text-ink sm:text-5xl">
        {value}
        {unit && <span className="ml-1.5 font-ui text-xs text-muted">{unit}</span>}
      </p>
      <p className="mt-3 text-xs text-muted">{label}</p>
    </div>
  )
}

/** 今日专注：数据全部来自当前浏览器的 IndexedDB，首次访问显示空状态。 */
export function TodayFocus() {
  const { data, isPending, isError } = useTodayFocus()

  return (
    <section aria-labelledby="focus-title" className="mt-24 sm:mt-32">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="border-b border-line pb-5">
          <p className="text-xs font-medium text-accent-deep">03 / 专注</p>
          <h2 id="focus-title" className="mt-3 font-cn-serif text-4xl leading-tight text-ink sm:text-5xl">
            今天的专注
          </h2>
        </div>

        <div className="mt-8 min-h-[190px]">
          {isPending ? (
            <div className="flex items-center gap-3 text-sm text-muted" role="status" aria-live="polite">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              正在读取本地数据…
            </div>
          ) : isError || !data ? (
            <p className="text-sm text-muted">暂时无法从这个浏览器读取今天的数据。</p>
          ) : !data.hasActivity ? (
            <div className="max-w-xl rounded-2xl border border-line bg-card p-8 shadow-soft sm:p-10">
              <p className="font-cn-serif text-3xl leading-tight text-ink sm:text-4xl">
                从这一刻开始吧。
              </p>
              <p className="mt-3 text-sm text-muted">每一次专注，都会留在这里。</p>
              <Link
                to="/room/private"
                className="press mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                开始一次专注
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Metric
                value={data.focusSeconds > 0 && data.focusMinutes === 0 ? String(data.focusSeconds) : String(data.focusMinutes)}
                unit={data.focusSeconds > 0 && data.focusMinutes === 0 ? '秒' : '分钟'}
                label="专注时长"
              />
              <Metric value={String(data.sessionsCompleted)} unit="次" label="完成专注次数" />
              <Metric value={`${data.tasksCompleted}/${data.tasksTotal}`} unit="项" label="完成任务" />
            </div>
          )}
          {data && data.hasActivity && (
            <p className="mt-6 text-xs text-muted">
              今日目标 · {data.goalMinutes} 分钟 · 已完成 {Math.min(100, Math.round((data.focusMinutes / data.goalMinutes) * 100))}%
            </p>
          )}
        </div>

        <p className="mt-8 text-xs text-muted">仅保存在当前浏览器 · 无需登录</p>
      </div>
    </section>
  )
}
