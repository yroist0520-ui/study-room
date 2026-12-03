import Dexie, { type Table } from 'dexie'
import type {
  AccountLink,
  Companion,
  GuardEvent,
  GuardSettings,
  RoomConfigRecord,
  SceneFavoriteRecord,
  StudySessionRecord,
  StudyTaskRecord,
  SyncConflict,
  SyncQueueItem,
  SyncState,
  TimerSettings,
  TimerSnapshot,
  UserCompanionRecord,
  UserPreferencesRecord,
} from '@/types'
import { VERSION_UPGRADES } from './migrations'
import {
  DB_NAME,
  LEGACY_STORE_SPECS,
  STORE_SPECS,
  V3_STORE_SPECS,
  V4_STORE_SPECS,
  V5_STORE_SPECS,
} from './schema'

/** 显式声明每张表的主键类型，避免 any 并保证仓库层类型安全。 */
export class StudyRoomDatabase extends Dexie {
  studySessions!: Table<StudySessionRecord, string>
  studyTasks!: Table<StudyTaskRecord, string>
  sceneFavorites!: Table<SceneFavoriteRecord, string>
  userPreferences!: Table<UserPreferencesRecord, string>
  roomConfigs!: Table<RoomConfigRecord, string>
  userCompanions!: Table<UserCompanionRecord, string>
  timerSettings!: Table<TimerSettings, string>
  timerStates!: Table<TimerSnapshot, string>
  companions!: Table<Companion, string>
  guardSettings!: Table<GuardSettings, string>
  guardEvents!: Table<GuardEvent, string>
  syncQueue!: Table<SyncQueueItem, string>
  accountLinks!: Table<AccountLink, string>
  syncState!: Table<SyncState, string>
  syncConflicts!: Table<SyncConflict, string>

  constructor() {
    super(DB_NAME)
    // 逐级声明版本，保证旧库可以升级而不是被清空。
    this.version(1).stores(LEGACY_STORE_SPECS)
    this.version(2).stores(LEGACY_STORE_SPECS)
    this.version(3)
      .stores(V3_STORE_SPECS)
      .upgrade((transaction) => {
        const upgrade = VERSION_UPGRADES[3]
        return upgrade ? upgrade(transaction) : undefined
      })
    this.version(4)
      .stores(V4_STORE_SPECS)
      .upgrade((transaction) => {
        const upgrade = VERSION_UPGRADES[4]
        return upgrade ? upgrade(transaction) : undefined
      })
    this.version(5)
      .stores(V5_STORE_SPECS)
      .upgrade((transaction) => {
        const upgrade = VERSION_UPGRADES[5]
        return upgrade ? upgrade(transaction) : undefined
      })
    this.version(6)
      .stores(STORE_SPECS)
      .upgrade((transaction) => {
        const upgrade = VERSION_UPGRADES[6]
        return upgrade ? upgrade(transaction) : undefined
      })
  }
}

export const db = new StudyRoomDatabase()

export function isDatabaseAvailable(): boolean {
  return typeof indexedDB !== 'undefined'
}

/** 打开数据库；所有业务操作前统一调用，便于集中处理环境异常。 */
export async function openDatabase(): Promise<StudyRoomDatabase> {
  if (!isDatabaseAvailable()) {
    throw new Error('当前环境不支持 IndexedDB')
  }
  if (!db.isOpen()) {
    await db.open()
  }
  return db
}

/** 执行已注册的版本升级函数，供未来迁移流程调用。 */
export async function runVersionUpgrade(version: number): Promise<void> {
  const upgrade = VERSION_UPGRADES[version]
  if (!upgrade) return
  await db.transaction('rw', db.tables, async (transaction) => {
    await upgrade(transaction)
  })
}
