import { DEMO_DATA_NOTICE, getStudySceneById, studyScenes } from '@/features/scenes/data/studyScenes'
import type { Scene } from '@/types'

/**
 * 首页场景数据直接派生自全站统一 StudyScene，不在首页复制第二套数据。
 * 自习室与场景详情页读取同一份资源。
 */
export { DEMO_DATA_NOTICE }

export const heroScene: Scene = getStudySceneById('library')!

export const demoScenes: Scene[] = studyScenes.filter((scene) => scene.id !== 'library')
