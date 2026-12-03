// 探索页功能验证：列表 / 搜索 / 分类筛选 / 收藏 / 最近浏览
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

// 1. 页面已渲染真实内容，不是占位页
const h1 = document.querySelector('h1')
check('页面标题存在', Boolean(h1), h1?.textContent ?? '')
check('不是占位页', !document.body.innerText.includes('第一阶段'))

const cards = document.querySelectorAll('article')
check('渲染出场景卡片', cards.length >= 6, `实际 ${cards.length} 张`)

const counter = document.querySelector('[aria-live="polite"]')
check('显示结果计数', Boolean(counter), counter?.textContent ?? '')

// 2. 搜索
const search = document.querySelector('#scene-search')
check('搜索框存在', Boolean(search))

const setValue = (el, value) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
  setter.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

setValue(search, 'library')
await new Promise((r) => setTimeout(r, 400))
const afterSearch = document.querySelectorAll('article')
check('搜索能过滤结果', afterSearch.length > 0 && afterSearch.length < cards.length, `剩 ${afterSearch.length} 张`)
check(
  '搜索结果都含关键词',
  Array.from(afterSearch).every((c) => c.innerText.toLowerCase().includes('library')),
  Array.from(afterSearch)
    .map((c) => c.querySelector('h3')?.textContent)
    .join(','),
)

// 清空
const clearBtn = document.querySelector('button[aria-label="清除搜索"]')
if (clearBtn) clearBtn.click()
await new Promise((r) => setTimeout(r, 400))
check('清除搜索后恢复全部', document.querySelectorAll('article').length === cards.length)

// 3. 分类筛选
const categoryButtons = Array.from(document.querySelectorAll('[aria-label="场景分类"] button'))
check('存在分类筛选按钮', categoryButtons.length >= 3, `实际 ${categoryButtons.length} 个`)

const cafeBtn = categoryButtons.find((b) => b.textContent.trim() === 'Cafe')
if (cafeBtn) {
  cafeBtn.click()
  await new Promise((r) => setTimeout(r, 400))
  const cafeCards = document.querySelectorAll('article')
  check('分类筛选生效', cafeCards.length === 1, `实际 ${cafeCards.length} 张`)
  check(
    '分类结果正确',
    cafeCards[0]?.innerText.includes('Coffee House'),
    cafeCards[0]?.querySelector('h3')?.textContent ?? '',
  )
  // 恢复
  categoryButtons.find((b) => b.textContent.trim() === '全部分类')?.click()
  await new Promise((r) => setTimeout(r, 300))
}

// 4. 收藏
// 注意：筛选按钮也用了 aria-pressed，这里必须按 aria-label 精确选中收藏按钮。
const favButtons = Array.from(
  document.querySelectorAll('button[aria-label*="收藏 "]'),
)
check('存在收藏按钮', favButtons.length >= 6, `实际 ${favButtons.length} 个`)

const favBtn = favButtons[0]
check('收藏按钮初始未按下', favBtn.getAttribute('aria-pressed') === 'false', favBtn.getAttribute('aria-label'))

favBtn.click()
await new Promise((r) => setTimeout(r, 600))
check('点击后变为已收藏', favBtn.getAttribute('aria-pressed') === 'true')

// 校验 IndexedDB 真的写入了
const stored = await new Promise((resolve) => {
  const req = indexedDB.open('study-room-db')
  req.onsuccess = () => {
    const d = req.result
    const tx = d.transaction('sceneFavorites', 'readonly')
    const all = tx.objectStore('sceneFavorites').getAll()
    all.onsuccess = () => resolve(all.result)
    all.onerror = () => resolve([])
  }
  req.onerror = () => resolve([])
})
check('收藏写入 IndexedDB', stored.length === 1, `记录 ${stored.length} 条`)
check('收藏记录包含场景 ID', stored[0]?.sceneId === 'library', stored[0]?.sceneId ?? '')

// 收藏集合筛选
const favChip = Array.from(document.querySelectorAll('[aria-label="场景集合"] button')).find((b) =>
  b.textContent.includes('我的收藏'),
)
favChip?.click()
await new Promise((r) => setTimeout(r, 400))
const favCards = document.querySelectorAll('article')
check('「我的收藏」筛选只显示收藏项', favCards.length === 1, `实际 ${favCards.length} 张`)

// 取消收藏
const favChipBtn = document.querySelector('button[aria-label*="取消收藏"]')
favChipBtn?.click()
await new Promise((r) => setTimeout(r, 500))

const storedAfter = await new Promise((resolve) => {
  const req = indexedDB.open('study-room-db')
  req.onsuccess = () => {
    const d = req.result
    const tx = d.transaction('sceneFavorites', 'readonly')
    const all = tx.objectStore('sceneFavorites').getAll()
    all.onsuccess = () => resolve(all.result)
    all.onerror = () => resolve([])
  }
  req.onerror = () => resolve([])
})
check('取消收藏后 IndexedDB 记录被删除', storedAfter.length === 0, `记录 ${storedAfter.length} 条`)

// 5. 最近浏览
const recentChip = Array.from(document.querySelectorAll('[aria-label="场景集合"] button')).find((b) =>
  b.textContent.includes('最近浏览'),
)
recentChip?.click()
await new Promise((r) => setTimeout(r, 400))
const emptyState = document.body.innerText.includes('最近浏览还是空的')
check('未浏览过场景时显示空状态', emptyState)

return results
