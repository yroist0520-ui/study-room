// 深色主题可读性检查：遍历主要页面，检查是否有低对比度或不可见元素
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(fg, bg) {
  const l1 = luminance(fg)
  const l2 = luminance(bg)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

function parseRgb(str) {
  const m = str.match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const parts = m[1].split(',').map((s) => parseFloat(s.trim()))
  return [parts[0], parts[1], parts[2]]
}

check('深色主题已应用', document.documentElement.dataset.theme === 'dark', document.documentElement.dataset.theme)

// 遍历所有可见文字元素，找出与背景对比度过低的
const lowContrast = []
const invisible = []
const elements = document.querySelectorAll('body *')

for (const el of elements) {
  if (el.children.length > 0) continue // 只看叶子节点
  const text = (el.textContent || '').trim()
  if (!text) continue

  const style = getComputedStyle(el)
  if (style.visibility === 'hidden' || style.display === 'none') continue
  if (Number(style.opacity) < 0.15) continue

  const rect = el.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) continue

  // 找最近的有背景色的祖先
  let bgEl = el
  let bgColor = 'rgba(0, 0, 0, 0)'
  while (bgEl && bgEl !== document.documentElement) {
    const c = getComputedStyle(bgEl).backgroundColor
    if (c && !c.includes('rgba(0, 0, 0, 0)') && c !== 'transparent') {
      bgColor = c
      break
    }
    bgEl = bgEl.parentElement
  }
  if (bgEl === document.documentElement) bgColor = getComputedStyle(document.body).backgroundColor

  const fg = parseRgb(style.color)
  const bg = parseRgb(bgColor)
  if (!fg || !bg) continue

  const ratio = contrast(fg, bg)
  const size = parseFloat(style.fontSize)
  const isBold = Number(style.fontWeight) >= 700
  const large = size >= 24 || (size >= 18.66 && isBold)
  const threshold = large ? 3 : 4.5

  if (ratio < threshold) {
    lowContrast.push({
      text: text.slice(0, 30),
      ratio: ratio.toFixed(2),
      need: threshold,
      size: Math.round(size),
      color: style.color,
      bg: bgColor,
    })
  }
  if (ratio < 1.2) {
    invisible.push({ text: text.slice(0, 30), ratio: ratio.toFixed(2) })
  }
}

check('没有完全不可见的文字', invisible.length === 0, JSON.stringify(invisible.slice(0, 5)))
check(
  '没有低于 WCAG AA 的文字对比度',
  lowContrast.length === 0,
  JSON.stringify(lowContrast.slice(0, 8)),
)

// 检查是否还有大面积的纯白残留
let whiteBlocks = 0
for (const el of elements) {
  const bg = getComputedStyle(el).backgroundColor
  if (bg === 'rgb(255, 255, 255)') {
    const rect = el.getBoundingClientRect()
    if (rect.width > 200 && rect.height > 200) whiteBlocks++
  }
}
check('没有大面积纯白残留', whiteBlocks === 0, `${whiteBlocks} 处`)

return { results, lowContrastCount: lowContrast.length }
