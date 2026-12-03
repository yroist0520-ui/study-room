import type { Scene } from '@/types'
import { FULL_SIZES, SceneImage } from './SceneImage'

/** Hero 主视觉：真实摄影图片 + 场景名与时间标签。 */
export function FeaturedScene({ scene }: { scene: Scene }) {
  return (
    <figure className="mt-10 sm:mt-12">
      <SceneImage
        src={scene.imageUrl}
        alt={scene.name}
        eager
        sizes={FULL_SIZES}
        className="aspect-[4/5] w-full rounded-2xl border border-line shadow-soft sm:aspect-[16/10] lg:aspect-[16/8]"
      />
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="font-medium text-ink">{scene.sceneLabel ?? scene.name}</span>
        <span className="flex items-center gap-3">
          <span>{scene.timeLabel ?? scene.category}</span>
          <span className="rounded-full bg-sage px-2.5 py-0.5 text-accent-deep">示例</span>
        </span>
      </figcaption>
    </figure>
  )
}
