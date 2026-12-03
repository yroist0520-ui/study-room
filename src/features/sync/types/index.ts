/**
 * 同步模块类型再导出。
 *
 * 类型定义统一放在 src/types/sync.ts，这里只做转发，
 * 避免 features/sync 与 src/types 两处出现重复定义。
 */
export type {
  AccountLink,
  CloudConnectionStatus,
  ConflictResolution,
  ConflictStrategy,
  MigrationSummary,
  MigrationTableDetail,
  SyncConflict,
  SyncOperation,
  SyncQueueItem,
  SyncState,
  SyncStatus,
  SyncTable,
} from '@/types/sync'
