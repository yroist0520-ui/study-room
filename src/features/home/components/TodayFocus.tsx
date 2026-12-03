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
    <div className="border-t border-line pt-4">
      <p className="font-editorial text-5xl leading-none text-ink sm:text-6xl">
        {value}
        <span className="ml-2 font-ui text-xs uppercase tracking-[0.18em] text-muted">{unit}</span>
      </p>
      <p className="mt-3 text-[10px] uppercase tracking-[0.2em] text-muted">{label}</p>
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
          <p className="text-[10px] uppercase tracking-[0.3em] text-accent">03 / Focus</p>
          <h2 id="focus-title" className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl lg:text-7xl">
            Your focus today.
          </h2>
        </div>

        <div className="mt-8 min-h-[190px]">
          {isPending ? (
            <div className="flex items-center gap-3 text-sm text-muted" role="status" aria-live="polite">
              <span className="h-1.5 w-1.5 animate-pulse bg-accent" />
              Reading your local data…
            </div>
          ) : isError || !data ? (
            <p className="text-sm text-muted">Today&apos;s data could not be read from this browser.</p>
          ) : !data.hasActivity ? (
            <div className="max-w-xl border border-line bg-paper p-8 sm:p-10">
              <p className="font-editorial text-4xl italic leading-tight text-ink sm:text-5xl">
                Your journey starts here.
              </p>
              <p className="mt-3 font-cn-serif text-sm text-muted">每一次专注，都会留在这里。</p>
              <Link
                to="/room/private"
                className="mt-6 inline-flex items-center gap-2 border-b border-ink pb-1 text-[11px] uppercase tracking-[0.2em] text-ink transition-opacity hover:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
              >
                Start a focus session
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
              <Metric
                value={data.focusSeconds > 0 && data.focusMinutes === 0 ? `${data.focusSeconds}s` : String(data.focusMinutes)}
                unit={data.focusSeconds > 0 && data.focusMinutes === 0 ? '' : 'min'}
                label="Focus time"
              />
              <Metric value={String(data.sessionsCompleted)} unit="done" label="Focus sessions" />
              <Metric value={`${data.tasksCompleted}/${data.tasksTotal}`} unit="tasks" label="Tasks completed" />
            </div>
          )}
          {data && data.hasActivity && (
            <p className="mt-6 text-xs text-muted">
              Daily goal · {data.goalMinutes} min · {Math.min(100, Math.round((data.focusMinutes / data.goalMinutes) * 100))}%
            </p>
          )}
        </div>

        <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-muted">
          From this browser only · no account required
        </p>
      </div>
    </section>
  )
}
