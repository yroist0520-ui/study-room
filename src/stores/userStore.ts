import { create } from 'zustand'
import { loadGuestIdentity } from '@/services/storage'
import { noopSyncAdapter } from '@/services/sync'
import type { AccountLinkRequest, UserProfile } from '@/types'
import type { Result } from '@/utils/result'

interface UserState {
  /**
   * 设备级游客 UUID。
   * 持久化在 localStorage，跨账号不变；它是「本设备的匿名身份」。
   */
  deviceGuestId: string
  /**
   * 当前活跃的数据作用域（scope）。
   *
   * 本地 IndexedDB 所有业务表都用它作为归属列（列名历史上叫 guestId）：
   * - 未登录时 = 设备游客作用域；
   * - 登录后 = 该账号在本设备上的专属作用域。
   *
   * 不同账号的作用域互不相同，因此同一台设备上先后登录两个账号时，
   * 第二个账号既读不到第一个账号的本地数据，也不会把它上传到自己的云端。
   */
  scopeId: string
  createdAt: number
  /** 当前是否处于未登录的游客模式。 */
  isGuest: boolean
  profile: UserProfile | null
  initialized: boolean
  /** 在应用挂载前调用一次；重复调用不会改变已有身份 */
  initialize: () => void
  /** 切换当前活跃作用域；传入空字符串表示回到设备游客作用域。 */
  setScope: (scopeId: string) => void
  setProfile: (profile: UserProfile | null) => void
  /** 未来注册后把游客数据合并到账号的入口，第一阶段返回明确的「不可用」 */
  prepareAccountLink: (request: AccountLinkRequest) => Promise<Result<void>>
}

export const useUserStore = create<UserState>((set, get) => ({
  deviceGuestId: '',
  scopeId: '',
  createdAt: 0,
  isGuest: true,
  profile: null,
  initialized: false,

  initialize: () => {
    if (get().initialized) return
    const identity = loadGuestIdentity()
    set({
      deviceGuestId: identity.id,
      // 未登录时作用域就是设备游客作用域。
      scopeId: identity.id,
      createdAt: identity.createdAt,
      isGuest: identity.isGuest,
      initialized: true,
    })
  },

  setScope: (scopeId) =>
    set((state) => ({
      scopeId,
      isGuest: scopeId === state.deviceGuestId || scopeId === '',
    })),

  setProfile: (profile) => set({ profile }),

  prepareAccountLink: (request) => noopSyncAdapter.linkAccount(request),
}))
