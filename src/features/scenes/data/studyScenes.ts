import { withBase } from '@/config/basePath'
import type { StudyScene } from '@/types'

/**
 * 全站统一场景数据（第三阶段契约，第四阶段自习室直接消费）。
 * - 全部为演示数据，isDemo: true；与用户真实学习数据完全隔离。
 * - 图片与视频集中在 public/scenes，替换素材只改这里。
 * - 每个场景的封面、第一视角、第三视角使用独立素材，绝不缩放同一张图伪造视角。
 */
export const DEMO_DATA_NOTICE = '示例场景 · 中国日常实景摄影'

export const studyScenes: StudyScene[] = [
  {
    id: 'library',
    name: '老图书馆',
    category: '图书馆',
    description: '一排排安静的书架，柔和的自然光，视线随空间一直延伸到尽头。',
    imageUrl: withBase('/scenes/hero-library.jpg'),
    coverImage: withBase('/scenes/hero-library.jpg'),
    // 三个视角使用三张不同的实景照片，不做同图缩放。
    firstPersonImage: withBase('/scenes/library-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/library-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/library-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/library-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/library-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/library-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['安静', '暖光', '书香'],
    isDemo: true,
    assetStatus: 'ready',
    sceneLabel: '老图书馆',
    timeLabel: '安静的时刻 / 柔和暖光',
  },
  {
    id: 'university-library',
    name: '大学图书馆',
    category: '图书馆',
    description: '现代校园里的阅览空间，窗外是另一种日常。',
    imageUrl: withBase('/scenes/university-library.jpg'),
    coverImage: withBase('/scenes/university-library.jpg'),
    // 第一视角：坐在窗边座位手持书翻阅；第三视角：从远处看阅览区里伏案的人。
    firstPersonImage: withBase('/scenes/university-library-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/university-library-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/university-library-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/university-library-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/university-library-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/university-library-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['校园', '图书馆', '自然光', '自习'],
    isDemo: true,
    assetStatus: 'ready',
  },
  {
    id: 'classroom',
    name: '教室',
    category: '学习空间',
    description: '一间安静的空教室，正好等一个新念头。',
    imageUrl: withBase('/scenes/classroom.jpg'),
    coverImage: withBase('/scenes/classroom.jpg'),
    // 第一视角：站在课桌间望向窗边；第三视角：坐在后排看整间教室。
    firstPersonImage: withBase('/scenes/classroom-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/classroom-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/classroom-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/classroom-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/classroom-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/classroom-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['教室', '日光', '清爽'],
    isDemo: true,
    assetStatus: 'ready',
  },
  {
    id: 'coffee-house',
    name: '街角咖啡馆',
    category: '咖啡馆',
    description: '靠窗的角落座位，一杯咖啡就在手边。',
    imageUrl: withBase('/scenes/coffee-house.jpg'),
    coverImage: withBase('/scenes/coffee-house.jpg'),
    // 第一视角：坐在窗边看杯与书；第三视角：望向店内另一个座位角。
    firstPersonImage: withBase('/scenes/coffee-house-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/coffee-house-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/coffee-house-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/coffee-house-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/coffee-house-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/coffee-house-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['咖啡馆', '温暖', '城市'],
    isDemo: true,
    assetStatus: 'ready',
  },
  {
    id: 'rainy-window',
    name: '雨天窗边',
    category: '家中',
    description: '让雨声把世界的喧闹都隔在窗外。',
    imageUrl: withBase('/scenes/rainy-window.jpg'),
    coverImage: withBase('/scenes/rainy-window.jpg'),
    // 第一视角：坐在桌前看雨中的窗外；第三视角：看整条湿漉漉的雨巷。
    firstPersonImage: withBase('/scenes/rainy-window-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/rainy-window-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/rainy-window-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/rainy-window-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/rainy-window-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/rainy-window-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['下雨', '窗景', '安心'],
    isDemo: true,
    assetStatus: 'ready',
  },
  {
    id: 'forest-cabin',
    name: '林中小屋',
    category: '静心独处',
    description: '藏在树林深处的一间小屋，远离所有嘈杂。',
    imageUrl: withBase('/scenes/forest-cabin.jpg'),
    coverImage: withBase('/scenes/forest-cabin.jpg'),
    // 第一视角：坐在屋里书桌前望山；第三视角：整片湖光山色。
    firstPersonImage: withBase('/scenes/forest-cabin-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/forest-cabin-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/forest-cabin-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/forest-cabin-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/forest-cabin-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/forest-cabin-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['树林', '小屋', '自然'],
    isDemo: true,
    assetStatus: 'ready',
  },
  {
    id: 'night-study',
    name: '夜晚自习',
    category: '家中',
    description: '当所有人都睡了，一页一页，慢慢读下去。',
    imageUrl: withBase('/scenes/night-study.jpg'),
    coverImage: withBase('/scenes/night-study.jpg'),
    // 第一视角：暖光灯笼座舱里，桌上茶杯与窗外湖景；第三视角：窗前书桌、书本与城市天际线。
    firstPersonImage: withBase('/scenes/night-study-first-person.jpg'),
    thirdPersonImage: withBase('/scenes/night-study-third-person.jpg'),
    firstPerson: {
      image: withBase('/scenes/night-study-first-person.jpg'),
      video: null,
      poster: withBase('/scenes/night-study-first-person.jpg'),
    },
    thirdPerson: {
      image: withBase('/scenes/night-study-third-person.jpg'),
      video: null,
      poster: withBase('/scenes/night-study-third-person.jpg'),
    },
    mediaType: 'photography',
    mediaMode: 'image',
    tags: ['夜晚', '阅读', '安静'],
    isDemo: true,
    assetStatus: 'ready',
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
