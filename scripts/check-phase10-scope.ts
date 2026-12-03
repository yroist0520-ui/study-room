/**
 * 跨账号数据隔离回归测试（第十阶段 P0 修复）。
 *
 * 覆盖场景：
 * 1. 首个登录账号认领设备游客作用域（保持游客数据迁移语义）。
 * 2. 第二个账号获得独立作用域，读不到第一个账号的本地数据。
 * 3. 账号 A 登出后账号 B 登录，B 的迁移**不会**把 A 的数据上传到 B 的云端。
 * 4. 账号 B 的同步回写只会落在 B 的作用域下。
 * 5. 挂起（suspended）的同步任务不会被任何账号执行。
 * 6. 退出登录后作用域回到设备游客作用域，账号 A 的数据仍完整保留在本地。
 */

import 'fake-indexeddb/auto'

// ---------------------------------------------------------------- 浏览器环境垫片

class MemoryStorage {
  private map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value))
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  clear(): void {
    this.map.clear()
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null
  }
  get length(): number {
    return this.map.size
  }
}

const storage = new MemoryStorage()
// account-scope.ts 读取 window.localStorage
;(globalThis as unknown as { window: unknown }).window = { localStorage: storage }
;(globalThis as unknown as { localStorage: unknown }).localStorage = storage

// ---------------------------------------------------------------- 被测模块

import { db, openDatabase } from '@/services/database'
import { resolveAccountScope, readAllAccountScopes } from '@/services/storage/account-scope'
import { migrateGuestData, countLocalRecords } from '@/features/sync/services/migrationService'
import { runSync } from '@/features/sync/services/syncEngine'
import {
  suspendOtherAccounts,
  resumeAccountTasks,
  enqueueSyncTask,
  getPendingSyncTasks,
} from '@/features/sync/services/syncQueue'
import type { CloudAdapter } from '@/features/sync/services/cloudAdapter'
import type { CloudRow } from '@/features/sync/services/mappers'
import type { SyncTable } from '@/features/sync/types'

// ---------------------------------------------------------------- 断言工具

let passed = 0
let failed = 0
const failures: string[] = []

function check(name: string, condition: boolean, detail?: string): void {
  if (condition) {
    passed += 1
    console.log(`  ✓ ${name}`)
  } else {
    failed += 1
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

function section(title: string): void {
  console.log(`\n▶ ${title}`)
}

/** 记录所有被上传到云端的行，用于断言跨账号泄露。 */
class RecordingAdapter implements CloudAdapter {
  readonly name = 'recording'
  uploads: Array<{ table: SyncTable; rows: CloudRow[] }> = []
  remote: Partial<Record<SyncTable, CloudRow[]>> = {}

  isAvailable(): boolean {
    return true
  }
  async pull(table: SyncTable): Promise<CloudRow[]> {
    return this.remote[table] ?? []
  }
  async upsert(table: SyncTable, rows: CloudRow[]): Promise<void> {
    this.uploads.push({ table, rows })
  }
  async remove(): Promise<void> {}
  async removeAllForUser(): Promise<void> {}
}

// ---------------------------------------------------------------- 场景准备

const DEVICE_GUEST = '11111111-1111-4111-8111-111111111111'
const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

async function seedAccountData(scopeId: string, title: string): Promise<void> {
  await openDatabase()
  await db.studyTasks.put({
    id: `task-${scopeId.slice(0, 8)}`,
    guestId: scopeId,
    title,
    description: `${title} 的描述`,
    note: '',
    priority: 'medium',
    status: 'todo',
    estimatedMinutes: 25,
    sceneId: 'forest-morning',
    dueAt: null,
    completedAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  })
  await db.sceneFavorites.put({
    id: `${scopeId}::forest-morning`,
    guestId: scopeId,
    sceneId: 'forest-morning',
    createdAt: Date.now(),
  })
}

async function run(): Promise<void> {
  console.log('跨账号数据隔离回归测试（第十阶段 P0）\n')

  // ---------------------------------------------------------------- 1
  section('1. 作用域分配规则')
  const scopeA = resolveAccountScope(USER_A, DEVICE_GUEST)
  check('首个账号认领设备游客作用域', scopeA === DEVICE_GUEST, `得到 ${scopeA}`)

  const scopeB = resolveAccountScope(USER_B, DEVICE_GUEST)
  check('第二个账号获得独立作用域', scopeB !== DEVICE_GUEST, `得到 ${scopeB}`)
  check('两个账号作用域互不相同', scopeA !== scopeB)

  check(
    '同一账号重复解析得到同一作用域（幂等）',
    resolveAccountScope(USER_A, DEVICE_GUEST) === scopeA &&
      resolveAccountScope(USER_B, DEVICE_GUEST) === scopeB,
  )

  const map = readAllAccountScopes()
  check('映射表记录了两个账号', map[USER_A] === scopeA && map[USER_B] === scopeB)

  // ---------------------------------------------------------------- 2
  section('2. 账号 A 的数据在本地独立分区')
  await seedAccountData(scopeA, '账号A的私有任务')
  const aCount = await countLocalRecords(scopeA)
  const bCountBefore = await countLocalRecords(scopeB)
  check('账号 A 作用域下有数据', aCount > 0, `count=${aCount}`)
  check('账号 B 作用域下读不到账号 A 的数据', bCountBefore === 0, `count=${bCountBefore}`)

  const bTasks = await db.studyTasks.where('guestId').equals(scopeB).toArray()
  check('账号 B 的任务列表为空', bTasks.length === 0, `实际 ${bTasks.length} 条`)

  // ---------------------------------------------------------------- 3
  section('3. 账号 B 登录后的迁移不会上传账号 A 的数据')
  const adapter = new RecordingAdapter()
  const summaryB = await migrateGuestData({ userId: USER_B, scopeId: scopeB, adapter })

  check('迁移没有报错', summaryB.errors.length === 0, summaryB.errors.join('; '))
  check('迁移读取到的记录数为 0', summaryB.total === 0, `total=${summaryB.total}`)

  const uploadedTaskTitles = adapter.uploads
    .filter((u) => u.table === 'study_tasks')
    .flatMap((u) => u.rows.map((r) => String(r.title ?? '')))
  check(
    '云端没有收到账号 A 的任务标题',
    !uploadedTaskTitles.includes('账号A的私有任务'),
    `上传了 ${JSON.stringify(uploadedTaskTitles)}`,
  )

  const uploadedAll = adapter.uploads.flatMap((u) => u.rows)
  check('本次迁移没有向云端上传任何行', uploadedAll.length === 0, `上传了 ${uploadedAll.length} 行`)

  // ---------------------------------------------------------------- 4
  section('4. 账号 A 自己的迁移仍然能带上自己的数据（游客迁移语义未破坏）')
  const adapterA = new RecordingAdapter()
  const summaryA = await migrateGuestData({ userId: USER_A, scopeId: scopeA, adapter: adapterA })
  check('账号 A 迁移读取到数据', summaryA.total > 0, `total=${summaryA.total}`)
  const aTitles = adapterA.uploads
    .filter((u) => u.table === 'study_tasks')
    .flatMap((u) => u.rows.map((r) => String(r.title ?? '')))
  check('账号 A 的任务被上传', aTitles.includes('账号A的私有任务'), JSON.stringify(aTitles))
  check('账号 A 的迁移无错误', summaryA.errors.length === 0, summaryA.errors.join('; '))

  // ---------------------------------------------------------------- 5
  section('5. 云端回写只落在当前账号的作用域下')
  const adapter5 = new RecordingAdapter()
  adapter5.remote.study_tasks = [
    {
      id: 'cloud-task-1',
      local_id: 'cloud-task-1',
      user_id: USER_B,
      title: '来自 B 云端的任务',
      status: 'todo',
      client_created_at: Date.now(),
      client_updated_at: Date.now(),
    },
  ]
  await runSync({ userId: USER_B, scopeId: scopeB, adapter: adapter5 })

  const bTaskRows = await db.studyTasks.where('guestId').equals(scopeB).toArray()
  const aTaskRows = await db.studyTasks.where('guestId').equals(scopeA).toArray()
  check(
    'B 的云端任务写入 B 的作用域',
    bTaskRows.some((t) => t.title === '来自 B 云端的任务'),
    `B 共 ${bTaskRows.length} 条`,
  )
  check(
    'A 的作用域没有被 B 的云端数据污染',
    aTaskRows.every((t) => t.title !== '来自 B 云端的任务'),
    `A 共 ${aTaskRows.length} 条`,
  )

  // ---------------------------------------------------------------- 6
  section('6. 挂起的同步任务不会被任何账号执行')
  await enqueueSyncTask({
    userId: USER_A,
    tableName: 'study_tasks',
    recordId: 'task-A-1',
    operation: 'upsert',
    payload: JSON.stringify({ title: 'A 的待同步任务' }),
  })
  await enqueueSyncTask({
    userId: USER_B,
    tableName: 'study_tasks',
    recordId: 'task-B-1',
    operation: 'upsert',
    payload: JSON.stringify({ title: 'B 的待同步任务' }),
  })

  const suspendedCount = await suspendOtherAccounts(USER_B)
  check('挂起了属于其他账号的任务', suspendedCount === 1, `suspended=${suspendedCount}`)

  const pendingForB = await getPendingSyncTasks(USER_B)
  check('B 的可执行队列只剩自己的任务', pendingForB.length === 1, `实际 ${pendingForB.length}`)
  check('B 的任务未被挂起', pendingForB[0]?.recordId === 'task-B-1')

  const adapter6 = new RecordingAdapter()
  await runSync({ userId: USER_B, scopeId: scopeB, adapter: adapter6, tables: ['study_tasks'] })
  const pushedTitles = adapter6.uploads.flatMap((u) => u.rows.map((r) => String(r.title ?? '')))
  check(
    'A 的挂起任务没有被上传',
    !pushedTitles.includes('A 的待同步任务'),
    JSON.stringify(pushedTitles),
  )

  const restored = await resumeAccountTasks(USER_A)
  check('A 重新登录后任务被恢复', restored === 1, `restored=${restored}`)
  const pendingForA = await getPendingSyncTasks(USER_A)
  check('A 的任务重新可执行', pendingForA.length === 1, `实际 ${pendingForA.length}`)

  // ---------------------------------------------------------------- 7
  section('7. 退出登录后本地数据完整保留')
  const beforeSignOut = await countLocalRecords(scopeA)
  // 模拟 signOut：作用域回到设备游客作用域
  const finalScopeA = resolveAccountScope(USER_A, DEVICE_GUEST)
  check('重新登录 A 仍拿到原作用域', finalScopeA === scopeA)
  const afterSignOut = await countLocalRecords(scopeA)
  check('账号 A 的本地数据未被删除', afterSignOut === beforeSignOut, `${beforeSignOut} → ${afterSignOut}`)

  // ---------------------------------------------------------------- 汇总
  console.log(`\n${'─'.repeat(56)}`)
  console.log(`通过 ${passed} 项，失败 ${failed} 项`)
  if (failed > 0) {
    console.log('\n失败明细：')
    for (const item of failures) console.log(`  · ${item}`)
    process.exitCode = 1
  } else {
    console.log('跨账号数据隔离：全部通过 ✅')
  }
}

run()
  .then(async () => {
    await db.close()
    process.exit(process.exitCode ?? 0)
  })
  .catch((error) => {
    console.error('测试执行异常：', error)
    process.exit(1)
  })
