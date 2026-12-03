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

  const field = 'min-h-[44px] w-full border border-line bg-card px-3 py-2 text-sm text-ink'

  return (
    <div className="space-y-4 border border-line bg-card p-5">
      <label className="block">
        <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Title</span>
        <input value={title} onChange={(event) => setTitle(event.target.value)} className={`mt-2 ${field}`} />
      </label>
      <label className="block">
        <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Description</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          className={`mt-2 ${field} resize-y`}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Priority</span>
          <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)} className={`mt-2 ${field}`}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Estimated minutes</span>
          <input type="number" min={1} max={480} value={estimatedMinutes} onChange={(event) => setEstimatedMinutes(event.target.value)} className={`mt-2 ${field}`} />
        </label>
        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">Due date</span>
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={`mt-2 ${field}`} />
        </label>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          className="min-h-[44px] border border-ink bg-ink px-5 text-[11px] uppercase tracking-[0.16em] text-paper"
        >
          Save task
        </button>
        <button type="button" onClick={onCancel} className="min-h-[44px] border border-line px-5 text-[11px] uppercase tracking-[0.16em] text-muted">
          Cancel
        </button>
      </div>
    </div>
  )
}
