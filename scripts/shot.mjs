// 截图脚本：node scripts/shot.mjs <url> <outfile> [waitMs] [width] [height] [fullPage]
// 环境变量 PROFILE_DIR：复用指定浏览器配置，可保留 IndexedDB / localStorage 状态。
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const [, , url, outfile, waitMsArg, widthArg, heightArg, fullArg] = process.argv
const waitMs = Number(waitMsArg ?? 3000)
const width = Number(widthArg ?? 1440)
const height = Number(heightArg ?? 900)
const fullPage = fullArg === 'full'
const PORT = 9500 + Math.floor(Math.random() * 300)

const SHELL =
  process.env.HOME +
  '/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell'

// PROFILE_DIR 存在时复用同一份浏览器配置，实现跨运行的会话持久化。
const userDir = process.env.PROFILE_DIR
  ? (mkdirSync(process.env.PROFILE_DIR, { recursive: true }), process.env.PROFILE_DIR)
  : mkdtempSync(join(tmpdir(), 'cdp-'))

const proc = spawn(
  SHELL,
  [
    '--no-sandbox',
    '--headless',
    `--user-data-dir=${userDir}`,
    `--remote-debugging-port=${PORT}`,
    `--window-size=${width},${height}`,
    '--hide-scrollbars',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function getWs() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`)
      const list = await res.json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await wait(200)
  }
  throw new Error('no CDP target')
}

const ws = new WebSocket(await getWs())
let msgId = 0
const pending = new Map()
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(JSON.stringify(msg.error)))
    else resolve(msg.result)
  }
}
await new Promise((r) => (ws.onopen = r))
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++msgId
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })

await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 700,
})
await send('Page.navigate', { url })
await wait(waitMs)

const shot = await send('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: fullPage,
})
mkdirSync(dirname(outfile), { recursive: true })
writeFileSync(outfile, Buffer.from(shot.data, 'base64'))
console.log('saved', outfile)

ws.close()
proc.kill()
process.exit(0)
