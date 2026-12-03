import { useState } from 'react'
import { toDateKey } from '@/db'
import { useHistory } from '@/hooks'

function formatClock(timestamp: number): string {
  const date = new Date(timestamp)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
}

const statusLabels: Record<string, string> = {
  completed: 'Completed',
  interrupted: 'Interrupted',
  abandoned: 'Abandoned',
  active: 'Active',
}

export function HistoryPage() {
  const [dateKey, setDateKey] = useState('')
  const { data: history, isPending } = useHistory(dateKey || undefined)

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Study tools</p>
          <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">Study history</h1>
          <p className="mt-4 text-sm text-muted">按本地日期查看真实学习记录，包含完成与中断的会话。</p>
        </div>
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Date</span>
          <input
            type="date"
            value={dateKey}
            onChange={(event) => setDateKey(event.target.value)}
            className="mt-2 min-h-[44px] border border-line bg-card px-3 text-sm text-ink"
          />
        </label>
      </div>

      {isPending ? (
        <p className="mt-10 text-sm text-muted">正在读取本地记录…</p>
      ) : !history?.length ? (
        <div className="mt-10 max-w-xl border border-line bg-card p-8 sm:p-10">
          <p className="font-editorial text-4xl italic text-ink">No sessions yet.</p>
          <p className="mt-3 font-cn-serif text-sm text-muted">完成一段专注后，记录会自动出现在这里。</p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-[0.16em] text-muted">
                <th className="py-3">Date</th>
                <th className="py-3">Start</th>
                <th className="py-3">End</th>
                <th className="py-3">Duration</th>
                <th className="py-3">Type</th>
                <th className="py-3">Scene / Task</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.id} className="border-b border-line text-ink">
                  <td className="py-3">{toDateKey(entry.startedAt)}</td>
                  <td className="py-3">{formatClock(entry.startedAt)}</td>
                  <td className="py-3">{entry.endedAt ? formatClock(entry.endedAt) : '—'}</td>
                  <td className="py-3 tabular-nums">{formatDuration(entry.durationSeconds)}</td>
                  <td className="py-3">{entry.sessionType === 'focus' ? 'Focus' : 'Break'}</td>
                  <td className="py-3">{entry.taskTitle ?? entry.sceneId ?? '—'}</td>
                  <td className="py-3">{statusLabels[entry.status] ?? entry.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
