// 设置页验证：主题切换、语言、每日目标、减少动效、持久化
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

const h1 = document.querySelector('h1')
check('设置页已渲染', h1?.textContent.includes('Preferences'), h1?.textContent ?? '')
check('不是占位页', !document.body.innerText.includes('后续阶段实现'))

// 1. 主题切换
const themeButtons = Array.from(document.querySelectorAll('button[aria-pressed]')).filter((b) =>
  ['浅色', '深色', '跟随系统'].includes(b.textContent.trim()),
)
check('存在主题选项', themeButtons.length === 3, `实际 ${themeButtons.length} 个`)

const darkBtn = themeButtons.find((b) => b.textContent.trim() === '深色')
darkBtn?.click()
await new Promise((r) => setTimeout(r, 800))

check('根元素应用深色主题', document.documentElement.dataset.theme === 'dark', document.documentElement.dataset.theme)
const bg = getComputedStyle(document.body).backgroundColor
check('深色主题背景已生效', bg === 'rgb(27, 28, 26)', bg)

const textColor = getComputedStyle(document.body).color
check('深色主题文字颜色已生效', textColor === 'rgb(236, 235, 230)', textColor)

// 2. 每日目标
const goalButtons = Array.from(document.querySelectorAll('button[aria-pressed]')).filter((b) =>
  b.textContent.includes('分钟'),
)
check('存在每日目标选项', goalButtons.length >= 5, `实际 ${goalButtons.length} 个`)

const goal90 = goalButtons.find((b) => b.textContent.trim() === '90 分钟')
goal90?.click()
await new Promise((r) => setTimeout(r, 700))
check('每日目标切换后按钮变为选中', goal90?.getAttribute('aria-pressed') === 'true')

// 3. 减少动效
const reduceCheckbox = document.querySelector('input[type="checkbox"]')
check('存在减少动效开关', Boolean(reduceCheckbox))
reduceCheckbox?.click()
await new Promise((r) => setTimeout(r, 700))
check(
  '减少动效已应用到根元素',
  document.documentElement.dataset.reduceMotion === 'true',
  document.documentElement.dataset.reduceMotion,
)

// 4. 持久化到 IndexedDB
const prefs = await new Promise((resolve) => {
  const req = indexedDB.open('study-room-db')
  req.onsuccess = () => {
    const d = req.result
    const tx = d.transaction('userPreferences', 'readonly')
    const all = tx.objectStore('userPreferences').getAll()
    all.onsuccess = () => resolve(all.result)
    all.onerror = () => resolve([])
  }
  req.onerror = () => resolve([])
})
check('偏好写入 IndexedDB', prefs.length >= 1, `记录 ${prefs.length} 条`)
const p = prefs[0]
check('主题已持久化', p?.theme === 'dark', p?.theme ?? '')
check('每日目标已持久化', p?.dailyGoalMinutes === 90, String(p?.dailyGoalMinutes ?? ''))
check('减少动效已持久化', p?.reduceMotion === true, String(p?.reduceMotion ?? ''))

// 5. 语言
const langButtons = Array.from(document.querySelectorAll('button[aria-pressed]')).filter((b) =>
  ['简体中文', 'English'].includes(b.textContent.trim()),
)
check('存在语言选项', langButtons.length === 2, `实际 ${langButtons.length} 个`)

// 6. 音量滑块
const sliders = document.querySelectorAll('input[type="range"]')
check('存在音量滑块', sliders.length >= 2, `实际 ${sliders.length} 个`)

return results
