/**
 * STUDY ROOM 生产静态服务器。
 *
 * 为什么不用 python -m http.server：
 * 应用使用 React Router，直接访问 /explore、/guard、/profile 等深层路由时，
 * 服务端必须回退到 index.html，否则会 404。Python 自带的静态服务器没有这个能力。
 *
 * 职责：
 * - 提供静态文件（含正确的 MIME 类型）
 * - 深层路由回退到 index.html
 * - 支持 Range 请求（场景视频拖动进度条需要）
 * - 监听 PORT 环境变量，绑定 0.0.0.0（部署平台要求）
 */

import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'

const ROOT = resolve('.')
const PORT = Number(process.env.PORT || 3000)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
}

function contentType(path) {
  return MIME[extname(path).toLowerCase()] || 'application/octet-stream'
}

/** 把 URL 路径安全地映射到磁盘路径，阻止目录穿越。 */
function resolvePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0])
  const cleaned = normalize(decoded).replace(/^(\.\.[/\\])+/, '')
  let target = join(ROOT, cleaned)
  if (!target.startsWith(ROOT)) target = ROOT
  return target
}

/** 是否为静态文件请求（有扩展名且文件存在）。 */
function isStaticFile(target) {
  if (!existsSync(target)) return false
  if (!statSync(target).isFile()) return false
  return extname(target) !== ''
}

function sendFile(req, res, target) {
  const stat = statSync(target)
  const type = contentType(target)
  const range = req.headers.range

  // 视频 Range 请求：返回 206 Partial Content，供播放器拖动进度条。
  if (range && type.startsWith('video/')) {
    const match = /bytes=(\d*)-(\d*)/.exec(range)
    if (match) {
      const start = match[1] ? Number(match[1]) : 0
      const end = match[2] ? Number(match[2]) : stat.size - 1
      if (start < stat.size && end >= start) {
        res.writeHead(206, {
          'Content-Type': type,
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Cache-Control': 'public, max-age=86400',
        })
        createReadStream(target, { start, end }).pipe(res)
        return
      }
    }
  }

  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    // index.html 不缓存，避免部署新版本后用户仍拿到旧入口。
    'Cache-Control': target.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
  })
  createReadStream(target).pipe(res)
}

const server = createServer((req, res) => {
  try {
    const target = resolvePath(req.url || '/')

    if (isStaticFile(target)) {
      sendFile(req, res, target)
      return
    }

    // 目录请求 → index.html
    if (existsSync(target) && statSync(target).isDirectory()) {
      const index = join(target, 'index.html')
      if (existsSync(index)) {
        sendFile(req, res, index)
        return
      }
    }

    // 深层路由回退到应用入口；保留真实 URL 让 React Router 解析。
    const fallback = join(ROOT, 'index.html')
    if (existsSync(fallback)) {
      sendFile(req, res, fallback)
      return
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not found')
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Internal server error')
  }
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`STUDY ROOM listening on 0.0.0.0:${PORT}`)
})
