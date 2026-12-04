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
  "/scenes/classroom-first-person.jpg": {
    "webp": "/media/scenes/classroom-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1333
  },
  "/scenes/classroom-third-person.jpg": {
    "webp": "/media/scenes/classroom-third-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 2000
  },
  "/scenes/classroom.jpg": {
    "webp": "/media/scenes/classroom.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1333
  },
  "/scenes/coffee-house-first-person.jpg": {
    "webp": "/media/scenes/coffee-house-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1332
  },
  "/scenes/coffee-house-third-person.jpg": {
    "webp": "/media/scenes/coffee-house-third-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1333
  },
  "/scenes/coffee-house.jpg": {
    "webp": "/media/scenes/coffee-house.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1335
  },
  "/scenes/forest-cabin-first-person.jpg": {
    "webp": "/media/scenes/forest-cabin-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1800
  },
  "/scenes/forest-cabin-third-person.jpg": {
    "webp": "/media/scenes/forest-cabin-third-person.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1333,
    "fullHeight": 2000
  },
  "/scenes/forest-cabin.jpg": {
    "webp": "/media/scenes/forest-cabin.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1333,
    "fullHeight": 2000
  },
  "/scenes/hero-library.jpg": {
    "webp": "/media/scenes/hero-library.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1334
  },
  "/scenes/library-first-person.jpg": {
    "webp": "/media/scenes/library-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1334
  },
  "/scenes/library-third-person.jpg": {
    "webp": "/media/scenes/library-third-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 2000
  },
  "/scenes/night-study-first-person.jpg": {
    "webp": "/media/scenes/night-study-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 2000
  },
  "/scenes/night-study-third-person.jpg": {
    "webp": "/media/scenes/night-study-third-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1334
  },
  "/scenes/night-study.jpg": {
    "webp": "/media/scenes/night-study.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 2000
  },
  "/scenes/rainy-window-first-person.jpg": {
    "webp": "/media/scenes/rainy-window-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1332
  },
  "/scenes/rainy-window-third-person.jpg": {
    "webp": "/media/scenes/rainy-window-third-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1333
  },
  "/scenes/rainy-window.jpg": {
    "webp": "/media/scenes/rainy-window.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1333
  },
  "/scenes/university-library-first-person.jpg": {
    "webp": "/media/scenes/university-library-first-person.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 2000
  },
  "/scenes/university-library-third-person.jpg": {
    "webp": "/media/scenes/university-library-third-person.webp",
    "widths": [
      600,
      900
    ],
    "fullWidth": 1500,
    "fullHeight": 2000
  },
  "/scenes/university-library.jpg": {
    "webp": "/media/scenes/university-library.webp",
    "widths": [
      600,
      900,
      1600
    ],
    "fullWidth": 2000,
    "fullHeight": 1500
  }
}
