import { useEffect, useState } from 'react'
import { buildSceneSrcSet, getSceneVariantSize, hasSceneVariant } from '@/utils/media'
import { MediaFallback } from './MediaFallback'

interface SceneImageProps {
  src: string
  alt: string
}

/**
 * 自习室内的静态场景图：object-cover 铺满整个画面，不保留黑边。
 *
 * 与首页的 SceneImage 不同，这里按视口裁剪填充，
 * 同时保留 WebP 变体，移动端同样受益。
 */
export function SceneImage({ src, alt }: SceneImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')

  useEffect(() => {
    setStatus('loading')
  }, [src])

  const variant = getSceneVariantSize(src)
  const srcSet = hasSceneVariant(src) ? buildSceneSrcSet(src) : undefined

  return (
    <div className="relative h-full w-full bg-[#111210]">
      {status === 'error' ? (
        <MediaFallback label={alt} detail="图片加载失败，已保留此备用状态。" />
      ) : (
        <picture>
          {srcSet && (
            <source type="image/webp" srcSet={srcSet} sizes="100vw" />
          )}
          <img
            src={src}
            alt={alt}
            width={variant?.width}
            height={variant?.height}
            decoding="async"
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              status === 'loaded' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </picture>
      )}
      {status === 'loading' && (
        <p className="absolute inset-0 flex items-center justify-center text-xs text-white/60">
          场景加载中…
        </p>
      )}
    </div>
  )
}
