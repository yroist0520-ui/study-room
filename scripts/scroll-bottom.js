// 滚动到页面底部后截图，验证底部导航不遮挡最后一行内容
window.scrollTo(0, document.body.scrollHeight)
await new Promise((r) => setTimeout(r, 800))
return {
  scrollY: window.scrollY,
  scrollHeight: document.body.scrollHeight,
  innerHeight: window.innerHeight,
  lastCardBottom: (() => {
    const cards = document.querySelectorAll('article')
    const last = cards[cards.length - 1]
    if (!last) return null
    const rect = last.getBoundingClientRect()
    return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) }
  })(),
}
