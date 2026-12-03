import type { Companion } from '@/types'

/**
 * 公共人物目录（演示数据）。所有素材路径集中在这里，组件不写死图片地址。
 * REAL 素材来自真实摄影抠图，动作变体由同一张素材派生，已在 assetNote 中明确说明。
 */
export const companionCatalog: Companion[] = [
  {
    id: 'real-ethan',
    name: 'Ethan',
    englishName: 'Ethan',
    description: '安静坐在你旁边的真实人物，适合需要一点陪伴感的空间。',
    style: 'real',
    avatarUrl: '/companions/real/character-01/avatar.webp',
    assets: {
      idle: '/companions/real/character-01/idle.webp',
      studying: '/companions/real/character-01/studying.webp',
      resting: '/companions/real/character-01/resting.webp',
      completed: '/companions/real/character-01/completed.webp',
      interrupted: '/companions/real/character-01/interrupted.webp',
    },
    animationType: 'image',
    personality: ['Quiet', 'Steady'],
    isPublished: true,
    sortOrder: 1,
    assetNote: '真实摄影抠图；动作变体由同一素材派生，不是独立拍摄。',
    suitableFor: ['Library', 'Home'],
  },
  {
    id: 'anime-hana',
    name: 'Hana',
    englishName: 'Hana',
    description: '日系插画风格的安静同伴，低头看书时最专注。',
    style: 'anime',
    avatarUrl: '/companions/anime/character-01/avatar.png',
    assets: {
      idle: '/companions/anime/character-01/idle.png',
      studying: '/companions/anime/character-01/studying.png',
      resting: '/companions/anime/character-01/resting.png',
      completed: '/companions/anime/character-01/completed.png',
      interrupted: '/companions/anime/character-01/interrupted.png',
    },
    animationType: 'sprite',
    personality: ['Gentle', 'Patient'],
    isPublished: true,
    sortOrder: 2,
    assetNote: '程序绘制的透明精灵演示素材，动作独立。',
    suitableFor: ['Library', 'Cafe', 'Classroom'],
  },
  {
    id: 'pixel-ren',
    name: 'Ren',
    englishName: 'Ren',
    description: '复古像素小人，保持清晰颗粒，适合轻松的专注氛围。',
    style: 'pixel',
    avatarUrl: '/companions/pixel/character-01/avatar.png',
    assets: {
      idle: '/companions/pixel/character-01/idle.png',
      studying: '/companions/pixel/character-01/studying.png',
      resting: '/companions/pixel/character-01/resting.png',
      completed: '/companions/pixel/character-01/completed.png',
      interrupted: '/companions/pixel/character-01/interrupted.png',
    },
    animationType: 'sprite',
    personality: ['Active', 'Playful'],
    isPublished: true,
    sortOrder: 3,
    assetNote: '64×96 像素绘制后按整数倍放大，保持颗粒清晰。',
    suitableFor: ['Cafe', 'Retreat', 'Night'],
  },
  {
    id: '3d-noah',
    name: 'Noah',
    englishName: 'Noah',
    description: '预制 3D 渲染风格的同伴，光线与空间感更接近真实场景。',
    style: '3d',
    avatarUrl: '/companions/3d/character-01/avatar.png',
    assets: {
      idle: '/companions/3d/character-01/idle.png',
      studying: '/companions/3d/character-01/studying.png',
      resting: '/companions/3d/character-01/resting.png',
      completed: '/companions/3d/character-01/completed.png',
      interrupted: '/companions/3d/character-01/interrupted.png',
    },
    animationType: 'image',
    personality: ['Quiet', 'Focused'],
    isPublished: true,
    sortOrder: 4,
    assetNote: '程序绘制的立体风格透明图片，非实时 3D 渲染。',
    suitableFor: ['Library', 'Learning Space', 'Retreat'],
  },
]

export function getCompanionById(id: string | null | undefined): Companion | null {
  if (!id) return null
  return companionCatalog.find((companion) => companion.id === id) ?? null
}
