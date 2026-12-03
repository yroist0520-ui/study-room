// 完整网络诊断：列出所有请求与响应状态
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = 'https://study-room-focus.app.workbuddy.host/?sharecode=BXZYXFZWQO'
const PORT = 9700 + Math.floor(Math.random() * 200)
const SHELL =
  process.env.HOME +
  '/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell'
const userDir = mkdtempSync(join(tmpdir(), 'netdiag-'))
const proc = spawn(SHELL, ['--no-sandbox', '--headless', `--user-data-dir=${userDir}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

async function getWs() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await wait(200)
  }
  throw new Error('no CDP')
}

const ws = new WebSocket(await getWs())
let id = 0
const pending = new Map()
const responses = new Map()
const failures = []
const logs = []

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const p = pending.get(msg.id)
    pending.delete(msg.id)
    p(msg.result)
    return
  }
  if (msg.method === 'Network.responseReceived') {
    const r = msg.params.response
    responses.set(msg.params.requestId, { status: r.status, url: r.url, mime: r.mimeType })
  }
  if (msg.method === 'Network.loadingFailed') {
    failures.push(`${msg.params.errorText} ${responses.get(msg.params.requestId)?.url ?? msg.params.requestId}`)
  }
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = (msg.params.args ?? []).map((a) => a.value ?? a.description ?? a.type).join(' ')
    logs.push(`[${msg.params.type}] ${text}`)
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    logs.push(`[exception] ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`)
  }
}
await new Promise((r) => (ws.onopen = r))
const send = (method, params = {}) => new Promise((resolve) => {
  const n = ++id
  pending.set(n, resolve)
  ws.send(JSON.stringify({ id: n, method, params }))
})

await send('Page.enable')
await send('Runtime.enable')
await send('Network.enable')
await send('Page.navigate', { url })
await wait(20000)

const evalResult = await send('Runtime.evaluate', {
  expression: `({rootLen: document.querySelector('#root')?.innerHTML.length ?? 0, body: document.body.innerText.slice(0,150)})`,
  returnByValue: true,
})

console.log('\n=== 页面状态 ===')
console.log(JSON.stringify(evalResult.result.value))

console.log('\n=== 所有响应 ===')
for (const [rid, r] of responses) {
  const short = r.url.replace('https://study-room-focus.app.workbuddy.host', '')
  if (true) {
    console.log(`  ${r.status} ${r.mime} ${short.slice(0, 90)}`)
  }
}
console.log(`  ... 共 ${responses.size} 个请求`)

if (failures.length) {
  console.log('\n=== 加载失败 ===')
  failures.slice(0, 10).forEach((f) => console.log('  ' + f))
}
if (logs.length) {
  console.log('\n=== 控制台 ===')
  logs.slice(0, 15).forEach((l) => console.log('  ' + l.slice(0, 300)))
}

ws.close()
proc.kill()
process.exit(0)
