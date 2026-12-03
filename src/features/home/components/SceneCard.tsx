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
      className={`group block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
        offsetClasses[index % offsetClasses.length]
      }`}
    >
      <div className="overflow-hidden rounded-xl border border-line bg-card shadow-soft transition-shadow group-hover:shadow-card">
        <SceneImage
          src={scene.imageUrl}
          alt={scene.name}
          sizes={CARD_SIZES}
          className={`w-full transition-transform duration-300 group-hover:scale-[1.03] ${aspectClasses[index % aspectClasses.length]}`}
        />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-accent-deep">{scene.category}</p>
          <h3 className="mt-1 font-cn-serif text-lg leading-tight text-ink sm:text-xl">{scene.name}</h3>
        </div>
        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">{scene.description}</p>
    </Link>
  )
}
