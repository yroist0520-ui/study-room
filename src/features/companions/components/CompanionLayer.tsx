import { useEffect, useState } from 'react'
import { useCompanionStore } from '@/stores'
import type { Perspective } from '@/types'
import { useCompanionAction } from '../hooks/useCompanionAction'
import { CompanionRenderer } from './CompanionRenderer'

interface CompanionLayerProps {
  perspective: Perspective
  editable: boolean
}

/** 独立于场景的人物展示层：默认第一视角隐藏人物，第三视角展示座位上的同伴。 */
export function CompanionLayer({ perspective, editable }: CompanionLayerProps) {
  const catalog = useCompanionStore((state) => state.catalog)
  const configs = useCompanionStore((state) => state.configs)
  const action = useCompanionAction()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(max-width: 640px)')
    const update = () => setIsMobile(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const visible = configs.filter(
    (config) => config.isVisible && (perspective === 'third' || config.showInFirstPerson),
  )
  const limited = isMobile ? visible.slice(0, 2) : visible

  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-label="陪伴人物层" data-companion-action={action}>
      {limited.map((config) => {
        const companion = catalog.find((item) => item.id === config.companionId)
        if (!companion) return null
        return (
          <div key={config.id} className="pointer-events-auto">
            <CompanionRenderer companion={companion} config={config} action={action} editable={editable} />
          </div>
        )
      })}
    </div>
  )
}
