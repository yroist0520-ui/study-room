// 阶段 2：回到探索页，验证「最近浏览」筛选能显示访问过的场景
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

const recentChip = Array.from(document.querySelectorAll('[aria-label="场景集合"] button')).find((b) =>
  b.textContent.includes('最近浏览'),
)
check('存在「最近浏览」筛选', Boolean(recentChip))

recentChip?.click()
await new Promise((r) => setTimeout(r, 600))

const cards = document.querySelectorAll('article')
check('最近浏览筛选有结果', cards.length === 1, `实际 ${cards.length} 张`)
check(
  '最近浏览显示的是访问过的场景',
  cards[0]?.innerText.includes('Rainy Window'),
  cards[0]?.querySelector('h3')?.textContent ?? '',
)

return results
