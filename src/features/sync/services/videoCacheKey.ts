/**
 * 场景视频缓存的共享约定（Service Worker 与页面同时引用，必须零依赖）。
 *
 * ## 为什么分区名不带版本号
 *
 * 场景视频是**用户主动下载**的资源（点击「缓存场景」才会下载）。
 * 应用版本更新时不应该把用户已经下载好的视频清掉 —— 那意味着用户
 * 要重新下载几十 MB 的文件。因此视频分区使用稳定名称 `study-room-videos`，
 * 与图片 / 人物素材的「按版本淘汰」策略刻意不同。
 *
 * ## 缓存键
 *
 * 缓存键 = 视频的**原始 URL**（不带任何查询参数）。
 *
 * 原因：`<video>` 元素播放时请求的就是原始 URL，
 * Service Worker 命中缓存时按同一个键查找，两边完全一致。
 * 「用户主动缓存过」这个语义由「存在于视频专用分区」来表达，
 * 不需要额外的查询参数标记。
 */

/** 视频缓存分区名（稳定，不随版本变化）。 */
export const VIDEO_CACHE_NAME = 'study-room-videos'

/** 记录缓存时间的自定义响应头（用于按时间淘汰最旧的一条）。 */
export const CACHED_AT_HEADER = 'x-study-room-cached-at'

/**
 * 取视频的缓存键（规范化后的绝对 URL）。
 *
 * 页面与 Service Worker 都会调用它，保证键完全一致。
 * 同时会去掉 `cache` 查询参数，避免历史实现残留的标记影响查找。
 */
export function toVideoCacheKey(url: string, origin: string): string {
  const parsed = new URL(url, origin)
  parsed.searchParams.delete('cache')
  return parsed.toString()
}
