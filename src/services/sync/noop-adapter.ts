import type { AccountLinkRequest } from '@/types'
import { err, type Result } from '@/utils/result'
import type { SyncAdapter, SyncPayload } from './types'

const unavailable = (): Result<void> => err(new Error('第一阶段未接入账号同步，请继续使用游客身份'))

export const noopSyncAdapter: SyncAdapter = {
  name: 'none',
  isAvailable: () => false,
  async linkAccount(_request: AccountLinkRequest): Promise<Result<void>> {
    return unavailable()
  },
  async push(_payload: SyncPayload): Promise<Result<void>> {
    return unavailable()
  },
  async pull(_guestId: string): Promise<Result<void>> {
    return unavailable()
  },
}
