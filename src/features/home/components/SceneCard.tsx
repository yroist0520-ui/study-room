import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Scene } from '@/types'
import { CARD_SIZES, SceneImage } from './SceneImage'

interface SceneCardProps {
  scene: Scene
  index: number
}

// 编辑式错落：不同图片比例 + 轻微纵向偏移，移动端保持整齐可读。
const aspectClasses = ['aspect-[4/5]', 'aspect-[3/4]', 'aspect-[4/5]', 'aspect-[4/5]', 'aspect-[3/4]', 'aspect-[4/5]']
const offsetClasses = ['', 'sm:mt-6', '', 'sm:mt-10', 'sm:mt-4', 'sm:mt-8']

export function SceneCard({ scene, index }: SceneCardProps) {
  return (
    <Link
      to={`/scene/${scene.id}`}
      className={`group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink ${
        offsetClasses[index % offsetClasses.length]
      }`}
    >
      <SceneImage
        src={scene.imageUrl}
        alt={scene.name}
        sizes={CARD_SIZES}
        className={`w-full border border-line ${aspectClasses[index % aspectClasses.length]}`}
      />
      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-accent">{scene.category}</p>
          <h3 className="mt-1 font-editorial text-xl leading-tight text-ink sm:text-2xl">{scene.name}</h3>
        </div>
        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted opacity-70" aria-hidden="true" />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">{scene.description}</p>
    </Link>
  )
}
