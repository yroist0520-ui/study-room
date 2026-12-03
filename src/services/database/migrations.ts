import type { Transaction } from 'dexie'
import type { CompanionConfig, GuardSettings, StudySessionRecord, StudyTaskRecord } from '@/types'

/**
 * 版本升级函数注册表。
 * 新增版本：schema.ts 递增 DB_VERSION → 在 db.ts 追加 version(n).stores(...).upgrade(...) → 在此注册。
 */

/** v3：保留所有旧数据，只给已有记录补齐新增字段。 */
const upgradeToV3: VersionUpgrade = async (tx) => {
  const tasks = tx.table<StudyTaskRecord, string>('studyTasks')
  const existingTasks = await tasks.toArray()
  await tasks.bulkPut(
    existingTasks.map((task) => ({
      ...task,
      description: task.description ?? task.note ?? '',
      priority: task.priority ?? 'medium',
      estimatedMinutes: task.estimatedMinutes ?? 25,
      note: task.note ?? '',
    })),
  )

  const sessions = tx.table<StudySessionRecord, string>('studySessions')
  const existingSessions = await sessions.toArray()
  await sessions.bulkPut(
    existingSessions.map((session) => ({
      ...session,
      roomId: session.roomId ?? null,
      taskId: session.taskId ?? null,
      durationSeconds: session.durationSeconds ?? session.durationSec ?? 0,
      sessionType: session.sessionType ?? 'focus',
    })),
  )
}

export type VersionUpgrade = (tx: Transaction) => void | Promise<void>

/** v4：旧人物记录补齐房间与摆放字段，公共人物目录由资源服务按需初始化。 */
const upgradeToV4: VersionUpgrade = async (tx) => {
  const table = tx.table<CompanionConfig, string>('userCompanions')
  const records = await table.toArray()
  await table.bulkPut(
    records.map((record, index) => ({
      id: record.id,
      guestId: record.guestId,
      companionId: record.companionId,
      roomId: record.roomId ?? null,
      positionX: record.positionX ?? 0.78,
      positionY: record.positionY ?? 0.72,
      scale: record.scale ?? 1,
      isVisible: record.isVisible ?? true,
      isLocked: record.isLocked ?? false,
      showInFirstPerson: record.showInFirstPerson ?? false,
      personality: record.personality ?? [],
      interactionLevel: record.interactionLevel ?? 'quiet',
      zIndex: record.zIndex ?? index + 1,
      createdAt: record.createdAt ?? Date.now(),
      updatedAt: record.updatedAt ?? Date.now(),
    })),
  )
}

/**
 * v5：新增监督官表。旧库升级时不修改任何已有记录，
 * 只确保已有的游客都拥有一条默认的监督官设置，避免升级后读取不到配置。
 */
const upgradeToV5: VersionUpgrade = async (tx) => {
  const preferences = tx.table<{ id: string; guestId: string }, string>('userPreferences')
  const existing = await preferences.toArray()
  const guardTable = tx.table<GuardSettings, string>('guardSettings')
  const now = Date.now()

  await guardTable.bulkPut(
    existing.map((row) => ({
      id: row.guestId,
      guestId: row.guestId,
      enabled: false,
      level: 'quiet' as const,
      visibilityAlert: true,
      idleAlert: true,
      focusCompleteAlert: true,
      breakCompleteAlert: true,
      reminderInterval: 20,
      cameraPreference: false,
      updatedAt: now,
    })),
  )
}

/**
 * v6：新增账号与同步表。旧库升级时不动任何已有业务数据，
 * 只建立空队列；账号关联与同步状态由登录流程按需写入。
 */
const upgradeToV6: VersionUpgrade = async () => {
  // syncQueue / accountLinks / syncState 都是新表，无需迁移旧数据。
  // 这里保留空实现，明确表达「升级不触碰既有记录」。
}

export const VERSION_UPGRADES: Readonly<Record<number, VersionUpgrade>> = Object.freeze({
  3: upgradeToV3,
  4: upgradeToV4,
  5: upgradeToV5,
  6: upgradeToV6,
})
