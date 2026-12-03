import type { AccountLinkRequest } from '@/types'
import type { Result } from '@/utils/result'

export interface SyncPayload {
  guestId: string
  changedAt: number
}

/**
 * 未来接入 Supabase 时实现此接口即可。
 * 第一阶段只存在 noop 实现，不伪造同步行为。
 */
export interface SyncAdapter {
  readonly name: string
  isAvailable(): boolean
  linkAccount(request: AccountLinkRequest): Promise<Result<void>>
  push(payload: SyncPayload): Promise<Result<void>>
  pull(guestId: string): Promise<Result<void>>
}
