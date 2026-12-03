import { db, openDatabase } from '@/services/database'
import type { StudyTaskRecord, TaskPriority } from '@/types'
import { createUuid } from '@/utils/uuid'
import { trackLocalChange } from '@/features/sync/services/syncTracker'

export interface TaskInput {
  title: string
  description: string
  priority: TaskPriority
  estimatedMinutes: number
  dueAt: number | null
}

/** v1 的 done 状态等同 completed；旧任务在这里归一化，不修改原始记录。 */
export function normalizeTask(record: StudyTaskRecord): StudyTaskRecord {
  return {
    ...record,
    description: record.description ?? record.note ?? '',
    note: record.note ?? '',
    priority: record.priority ?? 'medium',
    estimatedMinutes: record.estimatedMinutes ?? 25,
    status: record.status === 'done' ? 'completed' : record.status,
  }
}

export async function getTasks(scopeId: string): Promise<StudyTaskRecord[]> {
  await openDatabase()
  const records = await db.studyTasks.where('guestId').equals(scopeId).toArray()
  return records
    .map(normalizeTask)
    .sort((a, b) => b.createdAt - a.createdAt)
}

export async function createTask(scopeId: string, input: TaskInput): Promise<StudyTaskRecord> {
  await openDatabase()
  const now = Date.now()
  const record: StudyTaskRecord = {
    id: createUuid(),
    guestId: scopeId,
    title: input.title.trim(),
    description: input.description.trim(),
    note: input.description.trim(),
    priority: input.priority,
    status: 'todo',
    estimatedMinutes: input.estimatedMinutes,
    sceneId: null,
    dueAt: input.dueAt,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  }
  await db.studyTasks.put(record)
  await trackLocalChange('study_tasks', record.id, record)
  return record
}

export async function updateTask(scopeId: string, id: string, patch: Partial<TaskInput>): Promise<void> {
  await openDatabase()
  const record = await db.studyTasks.get(id)
  if (!record || record.guestId !== scopeId) throw new Error('任务不存在或无权修改')
  const next: StudyTaskRecord = {
    ...record,
    title: patch.title?.trim() ?? record.title,
    description: patch.description?.trim() ?? record.description,
    note: patch.description?.trim() ?? record.note,
    priority: patch.priority ?? record.priority,
    estimatedMinutes: patch.estimatedMinutes ?? record.estimatedMinutes,
    dueAt: patch.dueAt === undefined ? record.dueAt : patch.dueAt,
    updatedAt: Date.now(),
  }
  await db.studyTasks.put(next)
  await trackLocalChange('study_tasks', next.id, next)
}

export async function setTaskStatus(
  scopeId: string,
  id: string,
  status: 'todo' | 'in_progress' | 'completed',
): Promise<void> {
  await openDatabase()
  const record = await db.studyTasks.get(id)
  if (!record || record.guestId !== scopeId) throw new Error('任务不存在或无权修改')
  const next: StudyTaskRecord = {
    ...record,
    status,
    completedAt: status === 'completed' ? Date.now() : null,
    updatedAt: Date.now(),
  }
  await db.studyTasks.put(next)
  await trackLocalChange('study_tasks', next.id, next)
}

export async function deleteTask(scopeId: string, id: string): Promise<void> {
  await openDatabase()
  const record = await db.studyTasks.get(id)
  if (!record || record.guestId !== scopeId) throw new Error('任务不存在或无权删除')
  await db.studyTasks.delete(id)
  await trackLocalChange('study_tasks', id, record, 'delete')
}
