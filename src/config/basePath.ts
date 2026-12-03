/**
 * 应用的部署基路径。
 *
 * ## 为什么需要它
 *
 * 同一份构建产物可能部署在不同路径下：
 * - 域名根目录（`https://example.com/`）→ base = `/`
 * - GitHub Pages 项目站点（`https://user.github.io/study-room/`）→ base = `/study-room/`
 *
 * 如果把 `/sw.js`、`/icons/...` 这类绝对路径写死，部署到子路径时
 * Service Worker 会注册到错误的 scope，PWA 安装与离线能力直接失效。
 *
 * 因此统一从这里读取基路径，由构建期注入的 `VITE_BASE_PATH` 决定。
 */

/** 基路径，始终以 `/` 开头、以 `/` 结尾（根目录时为 `/`）。 */
export const BASE_PATH = normalizeBase(import.meta.env.VITE_BASE_PATH)

function normalizeBase(value: string | undefined): string {
  if (!value) return '/'
  let base = value.trim()
  if (!base.startsWith('/')) base = `/${base}`
  if (!base.endsWith('/')) base = `${base}/`
  return base
}

/** 拼接一个部署内的绝对路径。 */
export function withBase(path: string): string {
  const clean = path.startsWith('/') ? path.slice(1) : path
  return `${BASE_PATH}${clean}`
}

/** React Router 的 basename。根目录时传 `undefined`，避免生成多余的斜杠。 */
export const ROUTER_BASENAME = BASE_PATH === '/' ? undefined : BASE_PATH.replace(/\/$/, '')
