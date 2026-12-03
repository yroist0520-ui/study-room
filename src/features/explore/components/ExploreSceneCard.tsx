import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Heart, Play } from 'lucide-react'
import type { StudyScene } from '@/types'
import { CARD_SIZES, SceneImage } from '@/features/home/components/SceneImage'

interface ExploreSceneCardProps {
  scene: StudyScene
  /** 是否已收藏 */
  favorited: boolean
  /** 切换收藏；未提供时收藏按钮不可用 */
  onToggleFavorite?: (sceneId: string) => void
  /** 在网格中的序号，用于错落排版 */
  index: number
}

/**
 * 探索页的场景卡片。
 *
 * 相对首页的 SceneCard，这里额外提供收藏按钮与「直接进入」快捷入口，
 * 并对素材未就绪的场景给出明确提示（不假装资源可用）。
 */

// 编辑式错落：桌面端轻微纵向偏移，移动端保持整齐。
const offsetClasses = ['', 'sm:mt-6', '', 'sm:mt-10', '', 'sm:mt-8', '', 'sm:mt-4']

export function ExploreSceneCard({
  scene,
  favorited,
  onToggleFavorite,
  index,
}: ExploreSceneCardProps) {
  const hasMedia = useMemo(
    () =>
      Boolean(scene.firstPerson.image || scene.firstPerson.video) ||
      Boolean(scene.thirdPerson.image || scene.thirdPerson.video),
    [scene],
  )

  return (
    <article
      className={`group relative focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-ink ${
        offsetClasses[index % offsetClasses.length]
      }`}
    >
      <Link
        to={`/scene/${scene.id}`}
        className="block focus-visible:outline-none"
        aria-label={`查看场景详情：${scene.name}`}
      >
        <SceneImage
          src={scene.coverImage}
          alt={scene.name}
          sizes={CARD_SIZES}
          className="w-full border border-line aspect-[4/5]"
        />
      </Link>

      {/* 收藏按钮浮在图片右上角；点击不会触发卡片链接。 */}
      {onToggleFavorite && (
        <button
          type="button"
          onClick={() => onToggleFavorite(scene.id)}
          aria-pressed={favorited}
          aria-label={favorited ? `取消收藏 ${scene.name}` : `收藏 ${scene.name}`}
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center border border-line bg-paper/90 text-ink transition-colors hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Heart
            className={`h-4 w-4 ${favorited ? 'fill-ink text-ink' : 'text-muted'}`}
            aria-hidden="true"
          />
        </button>
      )}

      {/* 素材未就绪时明确提示，不使用假的可用状态。 */}
      {!hasMedia && (
        <span className="absolute left-2 top-2 bg-surface/90 px-2 py-1 text-[9px] uppercase tracking-[0.16em] text-muted">
          Preview only
        </span>
      )}

      <div className="mt-3">
        <p className="text-[10px] uppercase tracking-[0.2em] text-accent">{scene.category}</p>
        <h3 className="mt-1 font-editorial text-xl leading-tight text-ink sm:text-2xl">
          <Link
            to={`/scene/${scene.id}`}
            className="focus-visible:underline focus-visible:underline-offset-4"
          >
            {scene.name}
          </Link>
        </h3>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted">{scene.description}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {scene.tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="border border-line px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] text-muted"
          >
            {tag}
          </span>
        ))}
        <Link
          to={`/scene/${scene.id}`}
          className="ml-auto inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink focus-visible:text-ink"
        >
          Details
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      {/* 移动端两列时标题空间不足，进入按钮独占一行，避免标题被挤断。 */}
      <Link
        to={`/room/private?sceneId=${scene.id}`}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-ink px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:w-fit"
      >
        <Play className="h-3 w-3" aria-hidden="true" />
        Enter this space
      </Link>
    </article>
  )
}
