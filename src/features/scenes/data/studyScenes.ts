import { withBase } from '@/config/basePath'
import type { SceneMedia, StudyScene } from '@/types'

/**
 * 全站统一场景数据（第三阶段契约，第四阶段自习室直接消费）。
 * - 全部为演示数据，isDemo: true；与用户真实学习数据完全隔离。
 * - 图片与视频集中在 public/scenes，替换素材只改这里。
 * - 每个场景的封面、第一视角、第三视角使用独立素材；没有素材的视角保持 null，UI 会明确提示不可用。
 */
export const DEMO_DATA_NOTICE = 'Demonstration scenes · imagery from Unsplash'

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}`
const emptyMedia = (): SceneMedia => ({ image: null, video: null, poster: null })

export const studyScenes: StudyScene[] = [
  {
    id: 'library',
    name: 'The Library',
    category: 'Library',
    description: 'Rows of quiet books, soft light and a long view into the room.',
    imageUrl: withBase('/scenes/hero-library.jpg'),
    coverImage: withBase('/scenes/hero-library.jpg'),
    firstPersonImage: null,
    thirdPersonImage: null,
    firstPerson: emptyMedia(),
    thirdPerson: emptyMedia(),
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['quiet', 'warm light', 'books'],
    isDemo: true,
    assetStatus: 'ready',
    sourceUrl: unsplash('1481627834876-b7833e8f5570'),
    sceneLabel: 'THE LIBRARY',
    timeLabel: 'QUIET HOURS / WARM LIGHT',
  },
  {
    id: 'university-library',
    name: 'University Library',
    category: 'Library',
    description: 'A classic reading space with two distinct viewpoints and a gentle motion loop.',
    imageUrl: withBase('/scenes/university-library.jpg'),
    coverImage: withBase('/scenes/university-library.jpg'),
    // 三个资源互不相同：封面 / 第一视角桌面 / 第三视角完整空间
    firstPersonImage: withBase('/scenes/library-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/library-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/library-first-person.jpg'),
      video: withBase('/scenes/university-library-motion.webm'),
      poster: withBase('/scenes/library-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/library-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/library-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['library', 'natural light', 'study', 'two perspectives', 'motion'],
    isDemo: true,
    assetStatus: 'ready',
    sourceUrl: unsplash('1507842217343-583bb7270b66'),
  },
  {
    id: 'classroom',
    name: 'Classroom',
    category: 'Learning Space',
    description: 'An empty classroom, waiting for a new idea.',
    imageUrl: withBase('/scenes/classroom.jpg'),
    coverImage: withBase('/scenes/classroom.jpg'),
    firstPersonImage: null,
    thirdPersonImage: null,
    firstPerson: emptyMedia(),
    thirdPerson: emptyMedia(),
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['classroom', 'daylight', 'minimal'],
    isDemo: true,
    assetStatus: 'pending-replacement',
    sourceUrl: unsplash('1580582932707-520aed937b7b'),
  },
  {
    id: 'coffee-house',
    name: 'Coffee House',
    category: 'Cafe',
    description: 'The corner table by the window, coffee within reach.',
    imageUrl: withBase('/scenes/coffee-house.jpg'),
    coverImage: withBase('/scenes/coffee-house.jpg'),
    firstPersonImage: null,
    thirdPersonImage: null,
    firstPerson: emptyMedia(),
    thirdPerson: emptyMedia(),
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['cafe', 'warm', 'city'],
    isDemo: true,
    assetStatus: 'pending-replacement',
    sourceUrl: unsplash('1501339847302-ac426a4a7cbb'),
  },
  {
    id: 'rainy-window',
    name: 'Rainy Window',
    category: 'Home',
    description: 'Let the rain keep the rest of the world quiet.',
    imageUrl: withBase('/scenes/rainy-window.jpg'),
    coverImage: withBase('/scenes/rainy-window.jpg'),
    firstPersonImage: null,
    thirdPersonImage: null,
    firstPerson: emptyMedia(),
    thirdPerson: emptyMedia(),
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['rain', 'window', 'calm'],
    isDemo: true,
    assetStatus: 'pending-replacement',
    sourceUrl: unsplash('1515694346937-94d85e41e6f0'),
  },
  {
    id: 'forest-cabin',
    name: 'Forest Cabin',
    category: 'Retreat',
    description: 'A small cabin, deep in the trees, far from noise.',
    imageUrl: withBase('/scenes/forest-cabin.jpg'),
    coverImage: withBase('/scenes/forest-cabin.jpg'),
    firstPersonImage: null,
    thirdPersonImage: null,
    firstPerson: emptyMedia(),
    thirdPerson: emptyMedia(),
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['forest', 'cabin', 'nature'],
    isDemo: true,
    assetStatus: 'pending-replacement',
    sourceUrl: unsplash('1449158743715-0a90ebb6d2d8'),
  },
  {
    id: 'night-study',
    name: 'Night Study',
    category: 'Home',
    description: 'One page at a time, after everyone else has gone to bed.',
    imageUrl: withBase('/scenes/night-study.jpg'),
    coverImage: withBase('/scenes/night-study.jpg'),
    firstPersonImage: null,
    thirdPersonImage: null,
    firstPerson: emptyMedia(),
    thirdPerson: emptyMedia(),
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['night', 'reading', 'quiet'],
    isDemo: true,
    assetStatus: 'pending-replacement',
    sourceUrl: unsplash('1456513080510-7bf3a84b82f8'),
  },
]

/** 兼容需求文档中的示例 sceneId。 */
const sceneAliases: Record<string, string> = {
  'library-afternoon': 'university-library',
}

export function getStudySceneById(sceneId: string | null | undefined): StudyScene | null {
  if (!sceneId) return null
  const resolvedId = sceneAliases[sceneId] ?? sceneId
  return studyScenes.find((scene) => scene.id === resolvedId) ?? null
}

export const DEFAULT_SCENE_ID = 'university-library'
