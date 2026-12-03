import { useEffect, useState } from 'react'
import { buildSceneSrcSet, hasSceneVariant } from '@/utils/media'
import { sceneVariants } from '@/generated/mediaVariants'
import { MediaFallback } from './MediaFallback'

interface SceneImageProps {
  src: string
  alt: string
}

/**
 * 自习室内的静态场景图：object-contain 保留原始构图，不拉伸、不强制裁剪。
 *
 * 与首页的 SceneImage 不同，这里不裁剪，因此使用原始尺寸而非裁剪尺寸；
 * 同时保留 WebP 变体，移动端同样受益。
 */
export function SceneImage({ src, alt }: SceneImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')

  useEffect(() => {
    setStatus('loading')
  }, [src])

  const variant = sceneVariants[src]
  const srcSet = hasSceneVariant(src) ? buildSceneSrcSet(src) : undefined

  return (
    <div className="relative h-full w-full bg-[#111210]">
      {status === 'error' ? (
        <MediaFallback label={alt} detail="图片加载失败，已保留此备用状态。" />
      ) : (
        <>
          {/* 同图低透明度模糊底衬：填充竖屏留白，主图仍保持原始构图与清晰度 */}
          <picture>
            {srcSet && (
              <source type="image/webp" srcSet={srcSet} sizes="100vw" />
            )}
            <img
              src={src}
              alt=""
              aria-hidden="true"
              decoding="async"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl"
            />
          </picture>
          <picture>
            {srcSet && (
              <source type="image/webp" srcSet={srcSet} sizes="100vw" />
            )}
            <img
              src={src}
              alt={alt}
              width={variant?.fullWidth}
              height={variant?.fullHeight}
              decoding="async"
              onLoad={() => setStatus('loaded')}
              onError={() => setStatus('error')}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
                status === 'loaded' ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </picture>
        </>
      )}
      {status === 'loading' && (
        <p className="absolute inset-0 flex items-center justify-center text-[10px] uppercase tracking-[0.3em] text-white/45">
          Loading scene…
        </p>
      )}
    </div>
  )
}
