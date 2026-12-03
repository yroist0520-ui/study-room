import { useState } from 'react'
import { toDateKey } from '@/db'
import { useHistory } from '@/hooks'

function formatClock(timestamp: number): string {
  const date = new Date(timestamp)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m} 分 ${s} 秒` : `${s} 秒`
}

const statusLabels: Record<string, string> = {
  completed: '已完成',
  interrupted: '已中断',
  abandoned: '已放弃',
  active: '进行中',
}

export function HistoryPage() {
  const [dateKey, setDateKey] = useState('')
  const { data: history, isPending } = useHistory(dateKey || undefined)

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-xs font-medium text-accent-deep">学习工具</p>
          <h1 className="mt-3 font-cn-serif text-4xl leading-tight text-ink sm:text-5xl">学习历史</h1>
          <p className="mt-4 text-sm text-muted">按本地日期查看真实学习记录，包含完成与中断的会话。</p>
        </div>
        <label className="block">
          <span className="text-xs text-muted">选择日期</span>
          <input
            type="date"
            value={dateKey}
            onChange={(event) => setDateKey(event.target.value)}
            className="mt-2 min-h-[44px] rounded-lg border border-line bg-card px-3 text-sm text-ink shadow-soft focus-visible:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
        </label>
      </div>

      {isPending ? (
        <p className="mt-10 text-sm text-muted">正在读取本地记录…</p>
      ) : !history?.length ? (
        <div className="mt-10 max-w-xl rounded-2xl border border-line bg-card p-8 shadow-soft sm:p-10">
          <p className="font-cn-serif text-3xl text-ink">还没有学习记录</p>
          <p className="mt-3 text-sm text-muted">完成一段专注后，记录会自动出现在这里。</p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-card shadow-soft">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="px-4 py-3 font-medium">日期</th>
                <th className="px-4 py-3 font-medium">开始</th>
                <th className="px-4 py-3 font-medium">结束</th>
                <th className="px-4 py-3 font-medium">时长</th>
                <th className="px-4 py-3 font-medium">类型</th>
                <th className="px-4 py-3 font-medium">场景 / 任务</th>
                <th className="px-4 py-3 font-medium">状态</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.id} className="border-b border-line text-ink last:border-0">
                  <td className="px-4 py-3">{toDateKey(entry.startedAt)}</td>
                  <td className="px-4 py-3">{formatClock(entry.startedAt)}</td>
                  <td className="px-4 py-3">{entry.endedAt ? formatClock(entry.endedAt) : '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{formatDuration(entry.durationSeconds)}</td>
                  <td className="px-4 py-3">{entry.sessionType === 'focus' ? '专注' : '休息'}</td>
                  <td className="px-4 py-3">{entry.taskTitle ?? entry.sceneId ?? '—'}</td>
                  <td className="px-4 py-3">{statusLabels[entry.status] ?? entry.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
