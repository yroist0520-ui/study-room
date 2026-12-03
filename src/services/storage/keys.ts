/** localStorage 仅允许保存游客 UUID 和极少量 UI 配置，业务数据一律进入 IndexedDB。 */
export const STORAGE_KEYS = {
  guestId: 'study-room:guest-id',
  guestCreatedAt: 'study-room:guest-created-at',
  /** 账号 → 本地数据作用域 ID 的映射，用于多账号在同一设备上的数据隔离。 */
  accountScopes: 'study-room:account-scopes',
  ui: 'study-room:ui',
} as const
