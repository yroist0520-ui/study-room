/**
 * 场景视频的按需缓存。
 *
 * 原则（对应第九阶段要求）：
 * - **不预缓存视频**：大型视频体积大，默认即用即下，不占缓存。
 * - **用户主动缓存**：只有用户明确点击「缓存场景」时才写入缓存。
 * - **容量受控**：最多缓存 3 个场景，缓存条目超过上限自动淘汰最旧的。
 * - **不完整响应不落缓存**：Range 请求返回 206，不能当成完整资源缓存，
 *   因此缓存前会主动去掉 Range 头，确保拿到完整的 200 响应。
 * - **离线可播**：缓存键与 `<video>` 元素请求的 URL 完全一致
 *   （见 videoCacheKey.ts），Service Worker 命中后即可离线播放。
 *
 * 该模块与 Service Worker 的视频缓存分区（study-room-videos）配合工作。
 * Service Worker 侧负责「读」（把命中缓存的视频返回给播放器，
 * 并正确处理 Range 请求）；本模块负责「写」（下载完整副本并落盘）。
 */

import { CACHED_AT_HEADER, VIDEO_CACHE_NAME, toVideoCacheKey } from './videoCacheKey'

/** 最多缓存的视频数量。 */
export const MAX_CACHED_VIDEOS = 3

/** 缓存单个视频的体积上限（字节）。超过则不缓存。 */
export const MAX_VIDEO_BYTES = 12 * 1024 * 1024

export interface VideoCacheState {
  /** 已缓存的视频数量。 */
  count: number
  /** 是否已缓存指定视频。 */
  cached: boolean
  /** 缓存占用总字节数（浏览器估算）。 */
  bytes: number
}

export type VideoCacheResult =
  | { status: 'cached'; count: number }
  | { status: 'already-cached'; count: number }
  | { status: 'too-large'; size: number }
  | { status: 'failed'; message: string }
  | { status: 'unsupported' }

/** 判断当前环境是否支持 Cache Storage。 */
function supportsCache(): boolean {
  return typeof caches !== 'undefined'
}

/** 当前页面的来源，用于把相对 URL 解析成绝对 URL。 */
function currentOrigin(): string {
  return typeof location !== 'undefined' ? location.origin : 'http://localhost'
}

/** 取指定视频的缓存键。 */
function cacheKeyFor(url: string): string {
  return toVideoCacheKey(url, currentOrigin())
}

/**
 * 只在分区**已存在**时打开它。
 *
 * 用 caches.open 读取会在分区不存在时把它创建出来 ——
 * 那会让「用户还没缓存过任何视频」时也出现一个空分区，
 * 掩盖「视频默认不预下载」这一事实。读取路径统一走这里。
 */
async function openExistingVideoCache(): Promise<Cache | null> {
  if (!supportsCache()) return null
  try {
    if (!(await caches.has(VIDEO_CACHE_NAME))) return null
    return await caches.open(VIDEO_CACHE_NAME)
  } catch {
    return null
  }
}

/**
 * 把视频 URL 转成「可缓存」形式。
 *
 * @deprecated 缓存键现在就是原始 URL，见 toVideoCacheKey。
 * 保留这个导出是为了兼容可能仍在使用的旧调用点。
 */
export function toCacheableUrl(url: string): string {
  return cacheKeyFor(url)
}

/**
 * 从可缓存 URL 还原出原始 URL（用于比对是否已缓存）。
 *
 * @deprecated 缓存键现在就是原始 URL，见 toVideoCacheKey。
 */
export function toOriginalUrl(url: string): string {
  return cacheKeyFor(url)
}

/** 查询指定视频是否已经缓存。 */
export async function isVideoCached(url: string): Promise<boolean> {
  const cache = await openExistingVideoCache()
  if (!cache) return false
  try {
    const cached = await cache.match(cacheKeyFor(url))
    return Boolean(cached)
  } catch {
    return false
  }
}

/** 读取当前视频缓存的条目数与体积。 */
export async function getVideoCacheState(url: string): Promise<VideoCacheState> {
  const cache = await openExistingVideoCache()
  if (!cache) return { count: 0, cached: false, bytes: 0 }
  try {
    const keys = await cache.keys()
    let bytes = 0
    for (const key of keys) {
      const response = await cache.match(key)
      const length = response?.headers.get('content-length')
      if (length) bytes += Number(length)
    }
    return {
      count: keys.length,
      cached: await isVideoCached(url),
      bytes,
    }
  } catch {
    return { count: 0, cached: false, bytes: 0 }
  }
}

/**
 * 淘汰超出数量上限的条目。
 *
 * 优先淘汰「缓存时间」最早的一条；缺少时间标记时退化为按插入顺序淘汰。
 */
async function evictOverflow(cache: Cache, limit: number): Promise<void> {
  const keys = await cache.keys()
  if (keys.length <= limit) return

  const stamped = await Promise.all(
    keys.map(async (key) => {
      const response = await cache.match(key)
      const at = Number(response?.headers.get(CACHED_AT_HEADER) ?? 0)
      return { key, at }
    }),
  )

  stamped.sort((a, b) => a.at - b.at)
  const excess = stamped.length - limit
  for (let index = 0; index < excess; index += 1) {
    await cache.delete(stamped[index].key)
  }
}

/**
 * 缓存一个视频（用户主动触发）。
 *
 * 流程：先 HEAD 拿体积做上限判断 → 用不带 Range 的 GET 完整下载 →
 * 写入缓存 → 超出数量上限时淘汰最旧的一条。
 */
export async function cacheVideo(url: string): Promise<VideoCacheResult> {
  if (!supportsCache()) return { status: 'unsupported' }

  const key = cacheKeyFor(url)

  try {
    const cache = await caches.open(VIDEO_CACHE_NAME)

    // 已缓存则直接返回，避免重复下载。
    const existing = await cache.match(key)
    if (existing) {
      return { status: 'already-cached', count: (await cache.keys()).length }
    }

    // 先确认体积，避免把过大的视频写进缓存。
    let size = 0
    try {
      const head = await fetch(url, { method: 'HEAD' })
      const length = head.headers.get('content-length')
      if (length) size = Number(length)
    } catch {
      // HEAD 失败不阻断，继续尝试下载。
    }
    if (size > MAX_VIDEO_BYTES) {
      return { status: 'too-large', size }
    }

    // 完整下载（不带 Range，确保拿到 200 完整响应而不是 206 片段）。
    const response = await fetch(url, { method: 'GET' })
    if (!response.ok) {
      return { status: 'failed', message: `下载失败（HTTP ${response.status}）` }
    }
    if (response.status !== 200) {
      return { status: 'failed', message: `未取得完整资源（HTTP ${response.status}）` }
    }

    const contentLength = response.headers.get('content-length')
    const finalSize = contentLength ? Number(contentLength) : size
    if (finalSize > MAX_VIDEO_BYTES) {
      return { status: 'too-large', size: finalSize }
    }

    // 重新封装响应：打上缓存时间标记，并修正 content-length。
    // content-encoding 必须去掉 —— Blob 已经是解压后的字节，
    // 留着压缩标记会让 Range 切片时长度对不上。
    const blob = await response.blob()
    const headers = new Headers(response.headers)
    headers.delete('content-encoding')
    headers.set('content-length', String(blob.size))
    headers.set(CACHED_AT_HEADER, String(Date.now()))
    const stored = new Response(blob, {
      status: 200,
      statusText: 'OK',
      headers,
    })

    await cache.put(key, stored)
    await evictOverflow(cache, MAX_CACHED_VIDEOS)

    return { status: 'cached', count: (await cache.keys()).length }
  } catch (error) {
    return { status: 'failed', message: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * 清除全部视频缓存。
 * 只影响 Cache Storage 中的视频分区，不会触碰 IndexedDB 里的用户数据。
 */
export async function clearVideoCache(): Promise<void> {
  if (!supportsCache()) return
  try {
    await caches.delete(VIDEO_CACHE_NAME)
  } catch {
    // 忽略：清理失败不影响使用。
  }
}
