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
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Scene not found</p>
        <h1 className="mt-3 font-editorial text-5xl text-ink">This space is unavailable.</h1>
        <p className="mt-4 text-sm text-muted">没有找到场景 ID：{sceneId ?? '未知'}。请从场景列表重新选择。</p>
        <Link to="/explore" className="mt-8 inline-flex items-center gap-2 border border-ink px-5 py-2.5 text-[11px] uppercase tracking-[0.18em]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to spaces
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
        className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink focus-visible:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All spaces
      </Link>

      <div className="mt-8 border-b border-line pb-6">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">{scene.category}</p>
        <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">{scene.name}</h1>
        <p className="mt-4 max-w-2xl font-editorial text-xl italic text-muted">{scene.description}</p>
      </div>

      <SceneImage
        src={scene.coverImage}
        alt={scene.name}
        eager
        sizes={FULL_SIZES}
        className="mt-8 aspect-[16/10] w-full border border-line sm:aspect-[16/8]"
      />

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted">Perspectives</p>
          <p className="mt-3 text-sm text-ink">First person · {firstAvailable ? 'Available' : 'Not available yet'}</p>
          <p className="mt-1 text-sm text-ink">Third person · {thirdAvailable ? 'Available' : 'Not available yet'}</p>
          <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-muted">Media</p>
          <p className="mt-2 text-sm text-ink">Static image{scene.mediaMode === 'video' ? ' · Motion scene' : ''}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted">Tags</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {scene.tags.map((tag) => (
              <span key={tag} className="border border-line px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-muted">
                {tag}
              </span>
            ))}
          </div>
          <p className="mt-6 text-[10px] uppercase tracking-[0.2em] text-muted">{DEMO_DATA_NOTICE}</p>
        </div>
      </div>

      <Link
        to={`/room/private?sceneId=${scene.id}`}
        className="group mt-10 inline-flex items-center gap-3 border border-ink px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-ink transition-colors hover:bg-ink hover:text-paper active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Enter this space
        <ArrowUpRight
          className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </Link>
    </div>
  )
}
