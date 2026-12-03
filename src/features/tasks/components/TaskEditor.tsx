import { useEffect, useState } from 'react'
import type { StudyTaskRecord, TaskPriority } from '@/types'

interface TaskEditorProps {
  initial?: StudyTaskRecord | null
  onSubmit: (value: {
    title: string
    description: string
    priority: TaskPriority
    estimatedMinutes: number
    dueAt: number | null
  }) => void
  onCancel: () => void
}

function dateInputValue(timestamp: number | null): string {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function TaskEditor({ initial, onSubmit, onCancel }: TaskEditorProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? initial?.note ?? '')
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? 'medium')
  const [estimatedMinutes, setEstimatedMinutes] = useState(String(initial?.estimatedMinutes ?? 25))
  const [dueDate, setDueDate] = useState(dateInputValue(initial?.dueAt ?? null))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setTitle(initial?.title ?? '')
    setDescription(initial?.description ?? initial?.note ?? '')
    setPriority(initial?.priority ?? 'medium')
    setEstimatedMinutes(String(initial?.estimatedMinutes ?? 25))
    setDueDate(dateInputValue(initial?.dueAt ?? null))
  }, [initial])

  const submit = () => {
    if (!title.trim()) {
      setError('请输入任务标题')
      return
    }
    const minutes = Number(estimatedMinutes)
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 480) {
      setError('预计时间需在 1 - 480 分钟之间')
      return
    }
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      estimatedMinutes: Math.round(minutes),
      dueAt: dueDate ? new Date(`${dueDate}T23:59:59`).getTime() : null,
    })
    setError(null)
  }

  const field = 'min-h-[44px] w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink focus-visible:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-soft pop-in">
      <label className="block">
        <span className="text-xs text-muted">标题</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} className={`mt-2 ${field}`} />
      </label>
      <label className="block">
        <span className="text-xs text-muted">描述</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          className={`mt-2 ${field} resize-y`}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-xs text-muted">优先级</span>
          <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)} className={`mt-2 ${field}`}>
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs text-muted">预计时长（分钟）</span>
          <input type="number" min={1} max={480} value={estimatedMinutes} onChange={(event) => setEstimatedMinutes(event.target.value)} className={`mt-2 ${field}`} />
        </label>
        <label className="block">
          <span className="text-xs text-muted">截止日期</span>
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={`mt-2 ${field}`} />
        </label>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          className="inline-flex min-h-[44px] items-center rounded-full bg-accent px-5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          保存任务
        </button>
        <button type="button" onClick={onCancel} className="inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-accent hover:bg-sage press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          取消
        </button>
      </div>
    </div>
  )
}
