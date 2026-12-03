/**
 * 本文件由 scripts/optimize-images.mjs 自动生成，请勿手工编辑。
 *
 * 记录每个场景原图对应的 WebP 变体与可用宽度档位，
 * 供运行时拼接 srcset，避免请求不存在的文件。
 */

/** 场景原图 → WebP 变体信息 */
export interface SceneVariant {
  /** 全尺寸 WebP 地址 */
  webp: string
  /** 可用的响应式宽度档位 */
  widths: number[]
  /** 原图宽度 */
  fullWidth: number
  /** 原图高度 */
  fullHeight: number
}

export const sceneVariants: Record<string, SceneVariant> = {
  "/scenes/classroom.jpg": {
    "webp": "/media/scenes/classroom.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1000,
    "fullHeight": 563
  },
  "/scenes/coffee-house.jpg": {
    "webp": "/media/scenes/coffee-house.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1000,
    "fullHeight": 661
  },
  "/scenes/forest-cabin.jpg": {
    "webp": "/media/scenes/forest-cabin.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1000,
    "fullHeight": 667
  },
  "/scenes/hero-library.jpg": {
    "webp": "/media/scenes/hero-library.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1849
  },
  "/scenes/library-first-person.jpg": {
    "webp": "/media/scenes/library-first-person.webp",
    "widths": [],
    "fullWidth": 600,
    "fullHeight": 400
  },
  "/scenes/library-third-person.jpg": {
    "webp": "/media/scenes/library-third-person.webp",
    "widths": [],
    "fullWidth": 600,
    "fullHeight": 400
  },
  "/scenes/night-study.jpg": {
    "webp": "/media/scenes/night-study.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1000,
    "fullHeight": 751
  },
  "/scenes/rainy-window.jpg": {
    "webp": "/media/scenes/rainy-window.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1000,
    "fullHeight": 1500
  },
  "/scenes/university-library.jpg": {
    "webp": "/media/scenes/university-library.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1000,
    "fullHeight": 586
  }
}
