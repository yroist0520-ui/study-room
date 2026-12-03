/** 游客身份：不是注册账号，不携带任何登录态 */
export interface GuestIdentity {
  id: string
  createdAt: number
  isGuest: true
}

/** 未来注册账号后可填写的展示资料；第一阶段始终为 null */
export interface UserProfile {
  displayName: string
  avatarUrl: string | null
}

/**
 * 游客数据迁移到真实账号的请求结构。
 * 第一阶段仅声明类型，不发起任何同步。
 */
export interface AccountLinkRequest {
  guestId: string
  accountId: string
  provider: 'supabase' | 'unknown'
}
