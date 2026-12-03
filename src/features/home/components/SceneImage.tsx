import { useEffect, useState } from 'react'
import { buildSceneSrcSet, hasSceneVariant } from '@/utils/media'

interface SceneImageProps {
  src: string
  alt: string
  /** 外层容器类名，包含宽高比 */
  className?: string
  /** 是否优先加载（Hero 使用） */
  eager?: boolean
  /**
   * 固有尺寸（原始像素宽高）。
   * 提供后浏览器会在图片加载前预留空间，避免布局跳动。
   */
  width?: number
  height?: number
  /**
   * 响应式提示：告诉浏览器该图在各种视口下大约占多宽。
   * 直接决定 srcset 里选哪一档 —— 填得过大，移动端会白下载大图。
   */
  sizes?: string
}

/** 场景卡片在网格中的占位宽度（两列 / 三列 / 四列）。 */
export const CARD_SIZES = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
/** 整幅主视觉的占位宽度。 */
export const FULL_SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 66vw'

type ImageStatus = 'loading' | 'loaded' | 'error'

/**
 * 统一的场景图片组件：加载中淡入，失败时展示有设计感的备用状态。
 *
 * 性能要点：
 * - 使用 <picture> 优先加载 WebP 变体，并按显示宽度提供 srcset，
 *   移动端不再下载 2000px 的超大原图；
 * - 提供 width/height 时可预留空间，避免图片加载完成后的布局跳动；
 * - 非首屏图片使用 loading="lazy"。
 */
export function SceneImage({
  src,
  alt,
  className = '',
  eager = false,
  width,
  height,
  sizes = FULL_SIZES,
}: SceneImageProps) {
  const [status, setStatus] = useState<ImageStatus>('loading')

  useEffect(() => {
    setStatus('loading')
  }, [src])

  const srcSet = hasSceneVariant(src) ? buildSceneSrcSet(src) : undefined

  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      {status === 'error' ? (
        <div
          role="img"
          aria-label={`${alt}（图片加载失败）`}
          className="flex h-full w-full flex-col items-center justify-center border border-line bg-surface px-4 text-center"
        >
          <span className="font-editorial text-5xl leading-none text-ink/30">{alt.charAt(0)}</span>
          <span className="mt-3 text-[10px] uppercase tracking-[0.22em] text-muted">Image unavailable</span>
          <span className="mt-1 font-editorial text-lg italic text-muted">{alt}</span>
        </div>
      ) : (
        <picture>
          {srcSet && (
            <source type="image/webp" srcSet={srcSet} sizes={sizes} />
          )}
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={eager ? 'high' : 'auto'}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`h-full w-full object-cover transition-opacity duration-500 ${
              status === 'loaded' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </picture>
      )}
    </div>
  )
}
