// 最近浏览流程验证：先进入场景详情页 → 返回探索页 → 「最近浏览」应显示该场景
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

// 1. 进入一个场景详情页
location.href = '/scene/rainy-window'
await new Promise((r) => setTimeout(r, 1500))

const detailH1 = document.querySelector('h1')
check('详情页渲染成功', detailH1?.textContent.includes('Rainy Window'), detailH1?.textContent ?? '')

// 2. 最近浏览已写入 localStorage
const recentRaw = window.localStorage.getItem('study-room:recent-scenes:' + localStorage.getItem('study-room:guest-id'))
check('最近浏览已记录', Boolean(recentRaw && recentRaw.includes('rainy-window')), recentRaw ?? 'null')

// 3. 返回探索页
location.href = '/explore'
await new Promise((r) => setTimeout(r, 1800))

const recentChip = Array.from(document.querySelectorAll('[aria-label="场景集合"] button')).find((b) =>
  b.textContent.includes('最近浏览'),
)
check('存在「最近浏览」筛选', Boolean(recentChip))

recentChip?.click()
await new Promise((r) => setTimeout(r, 500))

const cards = document.querySelectorAll('article')
check('最近浏览筛选有结果', cards.length === 1, `实际 ${cards.length} 张`)
check(
  '最近浏览显示的是访问过的场景',
  cards[0]?.innerText.includes('Rainy Window'),
  cards[0]?.querySelector('h3')?.textContent ?? '',
)

return results
