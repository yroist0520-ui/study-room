// 通用 CDP 驱动：启动 headless Chrome，打开页面，执行脚本，返回结果。
// 用法：node scripts/cdp-run.mjs <url> <scriptFile> [waitMs] [width] [height]
// 环境变量 PROFILE_DIR：指定固定的 user-data-dir，可跨多次运行保留 IndexedDB / localStorage 状态。
import { spawn } from 'node:child_process'
import { readFileSync, mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [, , url, scriptFile, waitMsArg, widthArg, heightArg] = process.argv
const waitMs = Number(waitMsArg ?? 2500)
const width = Number(widthArg ?? 1440)
const height = Number(heightArg ?? 900)
const PORT = 9333 + Math.floor(Math.random() * 200)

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

const wsUrl = await getWs()
const ws = new WebSocket(wsUrl)
let msgId = 0
const pending = new Map()
const consoleLogs = []
const pageErrors = []
const failedRequests = []

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(JSON.stringify(msg.error)))
    else resolve(msg.result)
    return
  }
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = (msg.params.args ?? [])
      .map((a) => a.value ?? a.description ?? a.type)
      .join(' ')
    consoleLogs.push(`[${msg.params.type}] ${text}`)
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    pageErrors.push(d.exception?.description ?? d.text ?? 'unknown error')
  }
  if (msg.method === 'Network.loadingFailed') {
    failedRequests.push(`${msg.params.type} ${msg.params.errorText}`)
  }
}

await new Promise((r) => (ws.onopen = r))

function send(method, params = {}) {
  const id = ++msgId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
}

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width < 700,
})

await send('Page.navigate', { url })
await wait(waitMs)

const script = readFileSync(scriptFile, 'utf8')
const result = await send('Runtime.evaluate', {
  expression: `(async () => { ${script} })()`,
  awaitPromise: true,
  returnByValue: true,
})

if (result.exceptionDetails) {
  console.error('脚本异常：', JSON.stringify(result.exceptionDetails, null, 2))
} else {
  console.log(JSON.stringify(result.result.value, null, 2))
}

if (pageErrors.length) {
  console.log('\n--- 页面运行时异常 ---')
  for (const e of pageErrors) console.log('  ' + e.split('\n')[0])
}
const errLogs = consoleLogs.filter((l) => l.startsWith('[error]'))
if (errLogs.length) {
  console.log('\n--- console.error ---')
  for (const l of errLogs) console.log('  ' + l)
}
const badReq = failedRequests.filter((r) => !r.includes('net::ERR_ABORTED'))
if (badReq.length) {
  console.log('\n--- 失败请求 ---')
  for (const r of badReq.slice(0, 10)) console.log('  ' + r)
}

ws.close()
proc.kill()
process.exit(0)
