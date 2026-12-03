// 验证 GitHub Pages 子路径部署的完整行为
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

check('深链最终路径正确', location.pathname === '/study-room/explore', location.pathname)
check('深链渲染出真实页面', document.querySelector('h1')?.textContent.includes('Explore'), document.querySelector('h1')?.textContent ?? '')

const cards = document.querySelectorAll('article')
check('场景卡片已渲染', cards.length >= 6, `实际 ${cards.length} 张`)

// 资源是否从子路径加载
const imgs = Array.from(document.querySelectorAll('img'))
const brokenImgs = imgs.filter((i) => i.complete && i.naturalWidth === 0)
check('没有加载失败的图片', brokenImgs.length === 0, `失败 ${brokenImgs.length} 张 / 共 ${imgs.length} 张`)

// manifest
const manifestLink = document.querySelector('link[rel="manifest"]')
check(
  'manifest 指向子路径',
  manifestLink?.getAttribute('href') === '/study-room/manifest.webmanifest',
  manifestLink?.getAttribute('href') ?? '',
)

// Service Worker
const swReg = await navigator.serviceWorker.getRegistration()
check('Service Worker 已注册', Boolean(swReg), swReg ? swReg.scope : '未注册')

// 路由跳转
const navLinks = Array.from(document.querySelectorAll('a[href]'))
const settingsLink = navLinks.find((a) => a.getAttribute('href')?.includes('/settings'))
if (settingsLink) {
  settingsLink.click()
  await new Promise((r) => setTimeout(r, 900))
  check('客户端路由跳转到设置页', location.pathname === '/study-room/settings', location.pathname)
  check('设置页渲染正确', document.body.innerText.includes('Preferences'), '')
} else {
  check('找到设置页链接', false, '导航中未找到')
}

return results
