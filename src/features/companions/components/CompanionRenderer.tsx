import { useRef, type PointerEvent } from 'react'
import { useCompanionStore } from '@/stores'
import { buildCompanionWebp } from '@/utils/media'
import type { Companion, CompanionAction, CompanionConfig } from '@/types'

interface CompanionRendererProps {
  companion: Companion
  config: CompanionConfig
  action: CompanionAction
  editable: boolean
}

/**
 * 单个陪伴人物：独立渲染、动作素材缺失时回退头像、支持桌面/触摸拖动。
 *
 * 性能说明：拖动过程中**不**逐帧写入 Zustand（那会让整层人物每帧重渲染），
 * 而是直接修改当前元素的 style，松手时才提交一次状态与持久化。
 */
export function CompanionRenderer({ companion, config, action, editable }: CompanionRendererProps) {
  const dragRef = useRef<{ offsetX: number; offsetY: number; bounds: DOMRect } | null>(null)
  const elementRef = useRef<HTMLDivElement | null>(null)
  const commitPosition = useCompanionStore((state) => state.commitPosition)

  const asset = companion.assets[action] ?? companion.assets.idle ?? companion.avatarUrl
  const hasActionAsset = Boolean(companion.assets[action])
  // 人物素材已生成保留透明通道的 WebP 变体，不支持时自动回退原图。
  const companionWebp = buildCompanionWebp(asset)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!editable || config.isLocked) return
    const container = event.currentTarget.closest('[aria-label="陪伴人物层"]')
    if (!container) return
    const bounds = container.getBoundingClientRect()
    dragRef.current = {
      offsetX: event.clientX - (bounds.left + config.positionX * bounds.width),
      offsetY: event.clientY - (bounds.top + config.positionY * bounds.height),
      bounds,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
    event.stopPropagation()
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    const element = elementRef.current
    if (!drag || !element) return
    const { bounds } = drag
    // 直接写样式，避免每帧触发 React 重渲染。
    const nextX = (event.clientX - drag.offsetX - bounds.left) / bounds.width
    const nextY = (event.clientY - drag.offsetY - bounds.top) / bounds.height
    element.style.left = `${nextX * 100}%`
    element.style.top = `${nextY * 100}%`
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
    // 松手时一次性提交：写内存 + 落库。
    const { bounds } = drag
    const nextX = (event.clientX - drag.offsetX - bounds.left) / bounds.width
    const nextY = (event.clientY - drag.offsetY - bounds.top) / bounds.height
    commitPosition(config.id, nextX, nextY)
  }

  return (
    <div
      ref={elementRef}
      data-companion-id={companion.id}
      data-action={action}
      data-position-x={config.positionX.toFixed(3)}
      data-position-y={config.positionY.toFixed(3)}
      data-scale={config.scale.toFixed(2)}
      className={`absolute select-none ${editable && !config.isLocked ? 'cursor-grab active:cursor-grabbing' : ''}`}
      style={{
        left: `${config.positionX * 100}%`,
        top: `${config.positionY * 100}%`,
        width: `clamp(72px, ${config.scale * 14}vw, 190px)`,
        zIndex: config.zIndex,
        transform: 'translate(-50%, -50%)',
        touchAction: editable && !config.isLocked ? 'none' : 'auto',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <picture>
        {companionWebp && (
          <source type="image/webp" srcSet={companionWebp} />
        )}
        <img
          src={asset}
          alt={`${companion.name} · ${action}`}
          draggable={false}
          decoding="async"
          loading="lazy"
          className="pointer-events-none h-auto w-full object-contain"
        />
      </picture>
      {!hasActionAsset && (
        <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] uppercase tracking-[0.16em] text-white/50">
          action fallback
        </span>
      )}
    </div>
  )
}
