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
        className="aspect-[4/5] w-full border border-line sm:aspect-[16/10] lg:aspect-[16/8]"
      />
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.2em] text-muted">
        <span>{scene.sceneLabel ?? scene.name}</span>
        <span className="flex items-center gap-3">
          <span>{scene.timeLabel ?? scene.category}</span>
          <span className="border border-line px-2 py-0.5 text-accent">Demo</span>
        </span>
      </figcaption>
    </figure>
  )
}
