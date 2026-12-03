/** 陪伴人物公共目录与用户配置。 */

export type CompanionStyle = 'real' | 'anime' | 'pixel' | '3d'
export type CompanionAction = 'idle' | 'studying' | 'resting' | 'completed' | 'interrupted'
export type InteractionLevel = 'quiet' | 'gentle' | 'active'

/** 公共人物资源，不是用户数据；isPublished 为 false 时不展示为可用人物。 */
export interface Companion {
  id: string
  name: string
  englishName: string
  description: string
  style: CompanionStyle
  avatarUrl: string
  assets: Partial<Record<CompanionAction, string>>
  animationType: 'image' | 'video' | 'sprite'
  personality: string[]
  isPublished: boolean
  sortOrder: number
  /** 素材说明，例如「REAL 动作变体由同一张摄影素材派生」 */
  assetNote?: string
  /** 适配的场景标签 */
  suitableFor: string[]
}

/** 用户在某个房间中的人物配置；roomId 为 null 表示全局「我的陪伴人物」。 */
export interface CompanionConfig {
  id: string
  guestId: string
  companionId: string
  roomId: string | null
  positionX: number
  positionY: number
  scale: number
  isVisible: boolean
  isLocked: boolean
  showInFirstPerson: boolean
  personality: string[]
  interactionLevel: InteractionLevel
  zIndex: number
  createdAt: number
  updatedAt: number
}
