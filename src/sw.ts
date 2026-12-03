/// <reference lib="webworker" />
/**
 * STUDY ROOM Service Worker。
 *
 * 缓存分层（不同资源使用不同策略，不做「一把梭」缓存）：
 *
 * | 层 | 资源 | 策略 | 上限 |
 * |---|---|---|---|
 * | App Shell | HTML / JS / CSS / 字体 / 图标 | 预缓存 + 版本修订 | 由构建产物决定 |
 * | 场景图片 | /scenes/*.jpg|webp|avif | Cache First | 60 条 / 30 天 |
 * | 场景视频 | /scenes/*.webm|mp4 | 仅用户主动缓存后回读 | 3 条 / 单条 12MB |
 * | 人物素材 | /companions/** | Cache First | 80 条 / 30 天 |
 * | 云端接口 | /auth/v1/** /rest/v1/** | 完全不拦截 | — |
 *
 * 关键安全约束：
 * - **绝不缓存 Supabase 请求**：认证信息与用户私有数据一律直连网络，
 *   失败时由应用层回退到本地 IndexedDB（第八阶段的 Sync 模块负责）。
 * - **绝不触碰 IndexedDB**：Service Worker 只管理 Cache Storage，
 *   用户的学习记录、任务、同步队列都不在缓存里，清缓存不会丢数据。
 * - **不完整响应不落缓存**：视频缓存只由页面侧写入完整 200 响应；
 *   Range 请求（206）只在读取时切片段，不会被写回缓存。
 * - **视频不预缓存**：大型视频按需加载，避免首屏下载几十 MB。
 */

import { ExpirationPlugin } from 'workbox-expiration'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { createPartialResponse } from 'workbox-range-requests'
import { registerRoute } from 'workbox-routing'
import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies'
import { VIDEO_CACHE_NAME, toVideoCacheKey } from '@/features/sync/services/videoCacheKey'

declare const self: ServiceWorkerGlobalScope

/** 构建期注入的部署基路径，由 vite.config.ts 的 define 提供。 */
declare const __WB_BASE_PATH__: string

/**
 * 去掉部署基路径，得到站点内的相对路径。
 *
 * 应用可能部署在子路径（如 GitHub Pages 的 /study-room/），
 * 此时 url.pathname 是 `/study-room/scenes/x.jpg`，
 * 直接用 startsWith('/scenes/') 判断会全部失配，图片与视频缓存就形同虚设。
 */
function stripBase(pathname: string): string {
  const base = __WB_BASE_PATH__ || '/'
  if (base === '/') return pathname
  if (pathname === base.slice(0, -1)) return '/'
  if (pathname.startsWith(base)) return `/${pathname.slice(base.length)}`
  return pathname
}

// ---------------------------------------------------------------- 缓存版本
/**
 * 预缓存清单。
 *
 * 注意：`self.__WB_MANIFEST` 在构建时会被替换成真实的清单数组，
 * 且**整份源文件里只能出现一次**，因此这里先取出来再传递。
 */
const precacheManifest = self.__WB_MANIFEST

/**
 * 运行时缓存的名字带版本号。
 * 版本号变化时，旧缓存会在 activate 阶段被清掉（见下方 activate 处理）。
 * 注意：这里清理的只有 Cache Storage，绝不涉及 IndexedDB。
 *
 * 版本号**自动派生**自预缓存清单的内容哈希：
 * 只要 App Shell（HTML / JS / CSS / 图标等）有任何变化，版本号就会变化，
 * 旧版本的运行时缓存随即被清理 —— 不需要手工维护版本常量。
 */
function deriveCacheVersion(manifest: unknown[]): string {
  const parts = manifest.map((entry) => {
    if (typeof entry === 'string') return entry
    const item = entry as { url?: string; revision?: string | null }
    return `${item.url ?? ''}:${item.revision ?? ''}`
  })
  const text = parts.sort().join('|')
  // 简易 FNV-1a 变体，把清单映射成稳定的短版本号。
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36)
}

const CACHE_VERSION = deriveCacheVersion(precacheManifest)
const RUNTIME_CACHE_PREFIX = 'study-room'
const RUNTIME_CACHE = `${RUNTIME_CACHE_PREFIX}-${CACHE_VERSION}-runtime`

const IMAGE_CACHE = `${RUNTIME_CACHE_PREFIX}-${CACHE_VERSION}-images`
const COMPANION_CACHE = `${RUNTIME_CACHE_PREFIX}-${CACHE_VERSION}-companions`

/**
 * 视频缓存分区使用**稳定名称**，不带版本号。
 *
 * 原因：场景视频是用户主动点击「缓存场景」下载下来的资源，
 * 应用版本更新不应该把这些文件清掉（用户得重新下载几十 MB）。
 * 因此视频分区不参与按版本淘汰，而是由页面侧的 videoCache 模块
 * 按「最多 3 条 + 单条 12MB 上限」自行管理。
 */
const VIDEO_CACHE = VIDEO_CACHE_NAME

/**
 * 当前 SW 版本，用于前端判断「有新版本可用」。
 */
const SW_VERSION = CACHE_VERSION

// 注意：这里**不**在顶层调用 skipWaiting()。
// 更新策略是 prompt —— 新版本安装完成后先进入 waiting 状态，
// 由前端弹出提示，用户确认后再通过 SKIP_WAITING 消息激活，
// 这样不会打断正在进行的学习。
cleanupOutdatedCaches()

/**
 * 清理旧版本运行时缓存。
 *
 * 只删除本 SW 自己创建的、以 `study-room-` 开头、且不属于当前版本的缓存。
 * **绝不触碰 IndexedDB** —— 用户的学习记录、任务与同步队列都在 IndexedDB 里，
 * 与 Cache Storage 是两套完全独立的存储。
 *
 * @returns 被删除的缓存名
 */
async function cleanupStaleCaches(): Promise<string[]> {
  const names = await caches.keys()
  const current = new Set([RUNTIME_CACHE, IMAGE_CACHE, COMPANION_CACHE, `${RUNTIME_CACHE}-static`])
  const stale = names.filter(
    // 视频分区名称稳定（不带版本号），必须保留 —— 里面是用户主动下载的文件。
    (name) => name.startsWith(RUNTIME_CACHE_PREFIX) && name !== VIDEO_CACHE && !current.has(name),
  )
  await Promise.all(stale.map((name) => caches.delete(name)))
  return stale
}

// 激活时接管页面并清理旧版本缓存（仅在用户确认更新后触发）。
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      await cleanupStaleCaches()
    })(),
  )
})

// ---------------------------------------------------------------- App Shell
/**
 * 预缓存 App Shell：HTML / JS / CSS / 字体 / 图标。
 * 构建产物带有内容哈希，revision 变化即视为新版本，旧预缓存由 Workbox 自动清理。
 */
precacheAndRoute(precacheManifest)

/**
 * 导航请求统一回退到预缓存的 index.html。
 * 这样离线打开任意路由（/profile、/study/tasks 等）都能拿到应用外壳。
 */
const fileExtensionRegexp = /\/[^/?]+\.[^/]+$/
registerRoute(
  ({ request, url }) => {
    if (request.mode !== 'navigate') return false
    // 带扩展名的地址（如 /scenes/x.jpg）不是页面导航。
    if (url.pathname.match(fileExtensionRegexp)) return false
    return true
  },
  createHandlerBoundToURL('index.html'),
)

// ---------------------------------------------------------------- 云端接口
/**
 * Supabase 的认证与数据请求完全不拦截。
 *
 * 理由：
 * - 认证请求一旦被缓存会造成「假登录」或凭证过期难以排查；
 * - 用户私有数据放进公共缓存会在多账号之间泄露；
 * - 离线时的正确降级路径是本地 IndexedDB，而不是 Service Worker 缓存，
 *   否则会与第八阶段的 Sync 模块产生两套数据源。
 */
registerRoute(
  ({ url }) => url.origin === self.location.origin && stripBase(url.pathname).startsWith('/auth/v1/'),
  new NetworkOnly(),
)
registerRoute(
  ({ url }) => url.origin === self.location.origin && stripBase(url.pathname).startsWith('/rest/v1/'),
  new NetworkOnly(),
)

// ---------------------------------------------------------------- 场景图片
/**
 * 场景图片：Cache First。
 * 首次访问后进入缓存，再次访问直接读缓存，不产生网络请求。
 * 通过 ExpirationPlugin 限制总量并自动淘汰，避免无限增长。
 *
 * 路径说明：场景图有两处来源 ——
 * - /scenes/*：原始资源（不支持 WebP 时的回退）；
 * - /media/scenes/*：优化后的 WebP 变体（现代浏览器实际加载的）。
 * 两者都要缓存，否则换设备或回退时会丢失图片缓存。
 */
registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    url.origin === self.location.origin &&
    (stripBase(url.pathname).startsWith('/scenes/') || stripBase(url.pathname).startsWith('/media/scenes/')),
  new CacheFirst({
    cacheName: IMAGE_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        // 场景图片总量有限，60 条足够覆盖全部场景与视角图。
        maxEntries: 60,
        // 30 天后重新校验，避免长期占用空间。
        maxAgeSeconds: 60 * 60 * 24 * 30,
        purgeOnQuotaError: true,
      }),
    ],
  }),
)

// ---------------------------------------------------------------- 场景视频
/**
 * 场景视频：**默认不缓存**，仅在用户主动点击「缓存场景」时才会写入。
 *
 * 这里的职责是「读」而不是「写」：
 * - 写入由页面侧的 videoCache 模块完成（它知道用户点了哪个视频、
 *   体积上限是多少、什么时候该淘汰旧条目）。
 * - 本路由负责在播放器请求视频时，**优先返回已缓存的完整副本**，
 *   这样离线时也能播放已缓存的场景。
 *
 * 关键点：**`<video>` 元素发出的是 Range 请求**（用于拖动进度条 / 边下边播），
 * 直接把完整的 200 响应返回给 Range 请求会导致播放异常，
 * 因此这里用 workbox 的 createPartialResponse 从完整缓存里切出所需片段，
 * 返回正确的 206 Partial Content。
 *
 * 如果视频没有被主动缓存，则直接放行网络请求（不写入缓存），
 * 保证「大文件不预下载」这一要求成立。
 */
registerRoute(
  ({ request, url }) =>
    request.destination === 'video' &&
    url.origin === self.location.origin &&
    (stripBase(url.pathname).startsWith('/scenes/') || stripBase(url.pathname).startsWith('/media/scenes/')),
  async ({ request, url }) => {
    // 只有用户主动缓存过的视频才走缓存分支。
    // 用 caches.has 而不是 caches.open —— open 会创建分区，
    // 那会导致「用户还没缓存过任何视频」时分区就已经存在。
    if (!(await caches.has(VIDEO_CACHE))) {
      return fetch(request)
    }
    const cache = await caches.open(VIDEO_CACHE)
    const key = toVideoCacheKey(url.toString(), self.location.origin)
    const cached = await cache.match(key)
    if (!cached) {
      // 未缓存：直连网络，且**不写入缓存**（视频默认不占缓存）。
      return fetch(request)
    }

    // Range 请求：从完整缓存里切出对应片段，返回 206。
    if (request.headers.has('range')) {
      return createPartialResponse(request, cached)
    }

    return cached
  },
)

// ---------------------------------------------------------------- 人物素材
/**
 * 人物素材：Cache First + 数量上限。
 * 只缓存用户实际访问过的人物动作，不会预下载全部人物的全部动作。
 */
registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    url.origin === self.location.origin &&
    (stripBase(url.pathname).startsWith('/companions/') || stripBase(url.pathname).startsWith('/media/companions/')),
  new CacheFirst({
    cacheName: COMPANION_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        // 只保留最近访问过的 80 个素材文件。
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 30,
        purgeOnQuotaError: true,
      }),
    ],
  }),
)

// ---------------------------------------------------------------- 其他静态资源
/**
 * 字体与图标：Stale While Revalidate —— 先给缓存，后台更新，兼顾速度与新鲜度。
 */
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    (stripBase(url.pathname).startsWith('/fonts/') || stripBase(url.pathname).startsWith('/icons/')),
  new StaleWhileRevalidate({
    cacheName: `${RUNTIME_CACHE}-static`,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 40,
        maxAgeSeconds: 60 * 60 * 24 * 30,
        purgeOnQuotaError: true,
      }),
    ],
  }),
)

// ---------------------------------------------------------------- 版本清理
/**
 * 旧版本运行时缓存的清理已在 activate 阶段完成（见文件上方）。
 */

// ---------------------------------------------------------------- 消息通道
/**
 * 前端通过 postMessage 查询 SW 状态与缓存占用。
 */
self.addEventListener('message', (event) => {
  const data = event.data as { type?: string } | undefined
  if (!data) return

  // 用户确认更新 → 激活等待中的新版本。
  if (data.type === 'SKIP_WAITING') {
    void self.skipWaiting()
    return
  }

  // 手动触发旧缓存清理（与 activate 阶段使用的是同一个函数）。
  if (data.type === 'CLEAN_STALE_CACHES') {
    event.waitUntil(
      (async () => {
        const removed = await cleanupStaleCaches()
        const clients = await self.clients.matchAll({ type: 'window' })
        for (const client of clients) {
          client.postMessage({ type: 'STALE_CACHES_CLEANED', removed })
        }
      })(),
    )
    return
  }

  if (data.type !== 'GET_CACHE_STATUS') return

  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      const usage = await Promise.all(
        names.map(async (name) => {
          const cache = await caches.open(name)
          const keys = await cache.keys()
          return { name, entries: keys.length }
        }),
      )
      const clients = await self.clients.matchAll({ type: 'window' })
      for (const client of clients) {
        client.postMessage({ type: 'CACHE_STATUS', version: SW_VERSION, caches: usage })
      }
    })(),
  )
})

export {}
