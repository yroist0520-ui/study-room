// 线上深层路由与 PWA 验收
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

const path = location.pathname
check('当前路径', path, path)
const h1 = document.querySelector('h1')?.textContent ?? ''
check('页面渲染', h1.length > 0, h1.slice(0, 60))

const cards = document.querySelectorAll('article')
if (path.includes('explore')) {
  check('探索页有场景卡片', cards.length >= 6, `${cards.length} 张`)
}

// Service Worker
let sw = null
try {
  sw = await navigator.serviceWorker.getRegistration()
} catch (e) {}
check('Service Worker 已注册', Boolean(sw), sw?.scope ?? 'none')

// manifest 可访问
let manifestOk = false
try {
  const href = document.querySelector('link[rel="manifest"]')?.getAttribute('href') || '/manifest.webmanifest'
  const res = await fetch(href)
  const data = await res.json()
  manifestOk = res.ok && data.name === 'STUDY ROOM'
} catch (e) {}
check('manifest 可访问且内容正确', manifestOk, String(manifestOk))

// 深层路由客户端跳转
const link = Array.from(document.querySelectorAll('a[href]')).find((a) =>
  a.getAttribute('href')?.includes('/settings'),
)
if (link) {
  link.click()
  await new Promise((r) => setTimeout(r, 2500))
  check('客户端跳转设置页', location.pathname.includes('/settings'), location.pathname)
  check('设置页已渲染', document.body.innerText.includes('Preferences'), document.body.innerText.slice(0, 60))
}

return results
