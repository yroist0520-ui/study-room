import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { createTask, deleteTask, setTaskStatus, updateTask } from '@/db'
import { useTasks } from '@/hooks'
import { useUserStore } from '@/stores'
import type { StudyTaskRecord } from '@/types'
import { toDateKey } from '@/db/study'
import { TaskEditor } from './components/TaskEditor'

export function TasksPage() {
  const scopeId = useUserStore((state) => state.scopeId)
  const queryClient = useQueryClient()
  const { data: tasks, isPending } = useTasks()
  const [editing, setEditing] = useState<StudyTaskRecord | 'new' | null>(null)

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ['tasks', scopeId] })

  const createMutation = useMutation({
    mutationFn: (value: Parameters<typeof createTask>[1]) => createTask(scopeId, value),
    onSuccess: () => {
      invalidate()
      setEditing(null)
    },
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: Parameters<typeof updateTask>[2] }) => updateTask(scopeId, id, value),
    onSuccess: () => {
      invalidate()
      setEditing(null)
    },
  })
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'todo' | 'in_progress' | 'completed' }) =>
      setTaskStatus(scopeId, id, status),
    onSuccess: invalidate,
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTask(scopeId, id),
    onSuccess: invalidate,
  })

  const allTasks = tasks ?? []
  const todayKey = toDateKey(Date.now())
  const todayTasks = allTasks.filter((task) => toDateKey(task.createdAt) === todayKey)
  const pending = allTasks.filter((task) => task.status !== 'completed')
  const completed = allTasks.filter((task) => task.status === 'completed')

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Study tools</p>
          <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">Study tasks</h1>
          <p className="mt-4 text-sm text-muted">
            今日 {todayTasks.length} · 待完成 {pending.length} · 已完成 {completed.length} · 共 {allTasks.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="min-h-[44px] border border-ink px-5 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper"
        >
          New task
        </button>
      </div>

      {editing && (
        <div className="mt-6">
          <TaskEditor
            initial={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSubmit={(value) => {
              if (editing === 'new') createMutation.mutate(value)
              else updateMutation.mutate({ id: editing.id, value })
            }}
          />
        </div>
      )}

      {isPending ? (
        <p className="mt-10 text-sm text-muted">正在读取本地任务…</p>
      ) : allTasks.length === 0 ? (
        <div className="mt-10 max-w-xl border border-line bg-card p-8 sm:p-10">
          <p className="font-editorial text-4xl italic text-ink">Start with one small task.</p>
          <p className="mt-3 font-cn-serif text-sm text-muted">任务只保存在这台设备的浏览器中，不会伪造示例数据。</p>
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {[
            { title: 'Today', items: todayTasks },
            { title: 'Pending', items: pending },
            { title: 'Completed', items: completed },
          ].map((group) => (
            <section key={group.title} aria-labelledby={`task-group-${group.title}`}>
              <h2 id={`task-group-${group.title}`} className="border-b border-line pb-3 text-[10px] uppercase tracking-[0.22em] text-muted">
                {group.title} · {group.items.length}
              </h2>
              <ul className="mt-3 divide-y divide-line">
                {group.items.map((task) => (
                  <li key={task.id} className="flex flex-wrap items-center gap-3 py-4">
                    <button
                      type="button"
                      aria-label={task.status === 'completed' ? '取消完成' : '完成任务'}
                      onClick={() =>
                        statusMutation.mutate({
                          id: task.id,
                          status: task.status === 'completed' ? 'todo' : 'completed',
                        })
                      }
                      className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                        task.status === 'completed' ? 'border-ink bg-ink text-paper' : 'border-line'
                      }`}
                    >
                      {task.status === 'completed' ? '✓' : ''}
                    </button>
                    <div className="min-w-[180px] flex-1">
                      <p className={`text-sm ${task.status === 'completed' ? 'text-muted line-through' : 'text-ink'}`}>{task.title}</p>
                      {task.description && <p className="mt-1 text-xs text-muted">{task.description}</p>}
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-muted">{task.priority}</span>
                    <span className="text-[10px] text-muted">{task.estimatedMinutes} min</span>
                    <button type="button" onClick={() => setEditing(task)} className="min-h-[40px] px-3 text-xs text-muted hover:text-ink">
                      编辑
                    </button>
                    <button type="button" onClick={() => deleteMutation.mutate(task.id)} className="min-h-[40px] px-3 text-xs text-muted hover:text-ink">
                      删除
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
