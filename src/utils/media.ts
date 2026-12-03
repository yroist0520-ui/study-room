import { sceneVariants } from '@/generated/mediaVariants'
import { stripBase, withBase } from '@/config/basePath'

/**
 * 媒体资源辅助。
 *
 * 场景图提供 WebP 变体与响应式宽度档位；
 * 人物素材提供保留透明通道的 WebP 变体。
 * 不支持 WebP 的浏览器自动回退到原图（<picture> 的 img 兜底）。
 *
 * 路径约定：
 * - 数据中心（studyScenes / companionCatalog）里的路径已经过 withBase()，
 *   在子路径部署时形如 `/study-room/scenes/x.jpg`；
 * - sceneVariants 是自动生成文件，key 始终是规范路径 `/scenes/x.jpg`；
 * - 因此查询变体前必须用 stripBase() 归一化，生成 URL 时再用 withBase() 还原。
 */

/** 场景原图是否已生成优化变体。 */
export function hasSceneVariant(src: string): boolean {
  return Boolean(sceneVariants[stripBase(src)])
}

/**
 * 构造场景图的 srcset。
 * @returns 形如 `/study-room/media/scenes/x-600.webp 600w, ...` 的字符串
 */
export function buildSceneSrcSet(src: string): string | undefined {
  const canonical = stripBase(src)
  const variant = sceneVariants[canonical]
  if (!variant) return undefined

  const base = canonical.split('/').pop()?.replace(/\.[^.]+$/, '') ?? ''
  const entries = variant.widths.map(
    (width) => `${withBase(`/media/scenes/${base}-${width}.webp`)} ${width}w`,
  )
  // 末尾补上全尺寸，浏览器在超大屏时仍有合适资源。
  entries.push(`${withBase(variant.webp)} ${variant.fullWidth}w`)
  return entries.join(', ')
}

/** 读取场景变体的固有尺寸，避免图片加载完成后的布局跳动。 */
export function getSceneVariantSize(src: string): { width: number; height: number } | null {
  const variant = sceneVariants[stripBase(src)]
  if (!variant) return null
  return { width: variant.fullWidth, height: variant.fullHeight }
}

/**
 * 构造人物素材的 WebP 地址。
 * 未生成变体时返回 null，调用方回退到原图。
 */
export function buildCompanionWebp(src: string): string | null {
  const canonical = stripBase(src)
  if (!canonical.startsWith('/companions/')) return null
  const rest = canonical.slice('/companions/'.length)
  if (!rest.endsWith('.png')) return null
  return withBase(`/media/companions/${rest.slice(0, -4)}.webp`)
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
