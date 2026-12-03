import { useEffect } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { FULL_SIZES, SceneImage } from '@/features/home/components/SceneImage'
import { useUserStore } from '@/stores/userStore'
import { recordSceneVisit } from '@/db/scenes'
import { DEMO_DATA_NOTICE, getStudySceneById } from './data/studyScenes'

/** 场景详情页：展示统一 StudyScene 数据，并提供进入自习室的真实入口。 */
export function SceneDetailPage() {
  const { sceneId } = useParams<{ sceneId: string }>()
  const scene = getStudySceneById(sceneId)
  const scopeId = useUserStore((state) => state.scopeId)

  // 记录最近浏览（仅本地，按作用域隔离）。
  useEffect(() => {
    if (!scene || !scopeId) return
    recordSceneVisit(scopeId, scene.id)
  }, [scene, scopeId])

  if (!scene) {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-medium text-accent-deep">场景不存在</p>
        <h1 className="mt-3 font-cn-serif text-4xl text-ink">这个空间暂时无法访问</h1>
        <p className="mt-4 text-sm text-muted">没有找到场景 ID：{sceneId ?? '未知'}。请从场景列表重新选择。</p>
        <Link to="/explore" className="press mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回场景列表
        </Link>
      </div>
    )
  }

  const firstAvailable = Boolean(scene.firstPerson.image || scene.firstPerson.video)
  const thirdAvailable = Boolean(scene.thirdPerson.image || scene.thirdPerson.video)

  return (
    <div className="mx-auto w-full max-w-5xl">
      <Link
        to="/explore"
        className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink focus-visible:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        全部场景
      </Link>

      <div className="mt-8 border-b border-line pb-6">
        <p className="text-xs font-medium text-accent-deep">{scene.category}</p>
        <h1 className="mt-3 font-cn-serif text-4xl leading-tight text-ink sm:text-5xl">{scene.name}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">{scene.description}</p>
      </div>

      <SceneImage
        src={scene.coverImage}
        alt={scene.name}
        eager
        sizes={FULL_SIZES}
        className="mt-8 aspect-[16/10] w-full rounded-2xl border border-line shadow-card sm:aspect-[16/8]"
      />

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted">视角</p>
          <p className="mt-3 text-sm text-ink">第一视角 · {firstAvailable ? '可用' : '暂未提供'}</p>
          <p className="mt-1 text-sm text-ink">第三视角 · {thirdAvailable ? '可用' : '暂未提供'}</p>
          <p className="mt-4 text-xs text-muted">素材类型</p>
          <p className="mt-2 text-sm text-ink">静态摄影{scene.mediaMode === 'video' ? ' · 动态场景' : ''}</p>
        </div>
        <div>
          <p className="text-xs text-muted">标签</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {scene.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-sage px-3 py-1 text-xs text-accent-deep">
                {tag}
              </span>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted">{DEMO_DATA_NOTICE}</p>
        </div>
      </div>

      <Link
        to={`/room/private?sceneId=${scene.id}`}
        className="press group mt-10 inline-flex items-center gap-3 rounded-full bg-accent px-7 py-3.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        进入这个空间
        <ArrowUpRight
          className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </Link>
    </div>
  )
}
