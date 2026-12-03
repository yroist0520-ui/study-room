/** 场景元数据契约（第一阶段定义，第二阶段填充演示内容）。 */
export interface SceneSummary {
  id: string
  name: string
  description: string
  thumbnailUrl: string | null
}

/** 首页展示用的场景结构；所有场景数据都由统一 StudyScene 派生。 */
export interface Scene {
  id: string
  name: string
  category: string
  description: string
  imageUrl: string
  /** 待替换素材：第一人称视角图，没有素材时为 null */
  firstPersonImage: string | null
  /** 待替换素材：第三人称视角图，没有素材时为 null */
  thirdPersonImage: string | null
  mediaType: 'photography'
  tags: string[]
  /** 明确标记为演示数据，与用户真实学习数据区分 */
  isDemo: true
  /** ready = 已配置本地图片；pending-replacement = 等待替换素材 */
  assetStatus: 'ready' | 'pending-replacement'
  /** 素材来源说明；本地实景素材可不填 */
  sourceUrl?: string
  /** 主视觉用的场景标签 */
  sceneLabel?: string
  timeLabel?: string
}

export type SceneLoadState = 'idle' | 'loading' | 'ready' | 'error'

/** 自习室使用的媒体模式与视角。 */
export type MediaMode = 'image' | 'video'
export type Perspective = 'first' | 'third'

/** 单一视角对应的独立素材；image / video / poster 都是独立资源，禁止用 CSS 变换伪造视角。 */
export interface SceneMedia {
  image: string | null
  video: string | null
  poster: string | null
}

/**
 * 统一场景数据契约（自习室与首页共用）。
 * Scene 字段保留用于首页兼容，自习室读取 firstPerson / thirdPerson 资源。
 */
export interface StudyScene extends Scene {
  coverImage: string
  firstPerson: SceneMedia
  thirdPerson: SceneMedia
  /** 该场景是否具备视频素材；没有时只能使用静态图片模式 */
  mediaMode: MediaMode
}
