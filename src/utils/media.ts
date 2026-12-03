import { sceneVariants } from '@/generated/mediaVariants'

/**
 * 媒体资源辅助。
 *
 * 场景图提供 WebP 变体与响应式宽度档位；
 * 人物素材提供保留透明通道的 WebP 变体。
 * 不支持 WebP 的浏览器自动回退到原图（<picture> 的 img 兜底）。
 */

/** 场景原图是否已生成优化变体。 */
export function hasSceneVariant(src: string): boolean {
  return Boolean(sceneVariants[src])
}

/**
 * 构造场景图的 srcset。
 * @returns 形如 `/media/scenes/x-600.webp 600w, /media/scenes/x-900.webp 900w` 的字符串
 */
export function buildSceneSrcSet(src: string): string | undefined {
  const variant = sceneVariants[src]
  if (!variant) return undefined
  const entries = variant.widths.map(
    (width) => `/media/scenes/${src.split('/').pop()?.replace(/\.[^.]+$/, '')}-${width}.webp ${width}w`,
  )
  // 末尾补上全尺寸，浏览器在超大屏时仍有合适资源。
  entries.push(`${variant.webp} ${variant.fullWidth}w`)
  return entries.join(', ')
}

/**
 * 构造人物素材的 WebP 地址。
 * 未生成变体时返回 null，调用方回退到原图。
 */
export function buildCompanionWebp(src: string): string | null {
  if (!src.startsWith('/companions/')) return null
  const rest = src.slice('/companions/'.length)
  if (!rest.endsWith('.png')) return null
  return `/media/companions/${rest.slice(0, -4)}.webp`
}

/**
 * 判断浏览器是否支持 WebP。
 * 结果缓存一次即可 —— 现代浏览器全都支持，但仍保留检测以防万一。
 */
let webpSupport: boolean | null = null
export function supportsWebp(): boolean {
  if (webpSupport !== null) return webpSupport
  if (typeof document === 'undefined') return false
  const canvas = document.createElement('canvas')
  webpSupport = canvas.toDataURL('image/webp').startsWith('data:image/webp')
  return webpSupport
}
