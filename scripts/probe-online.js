// 线上站点验收：页面渲染、资源加载、PWA、深层路由
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

check('页面标题正确', document.title === 'STUDY ROOM', document.title)
check('应用已渲染', Boolean(document.querySelector('#root')?.children.length), String(document.querySelector('#root')?.children.length ?? 0))

const h1 = document.querySelector('h1')
check('首页标题渲染', Boolean(h1), h1?.textContent ?? '')

const imgs = Array.from(document.querySelectorAll('img'))
const failed = imgs.filter((i) => i.complete && i.naturalWidth === 0)
check('图片加载无失败', failed.length === 0, `失败 ${failed.length} / 共 ${imgs.length}`)

const scripts = Array.from(document.querySelectorAll('script[src]'))
check('JS 已加载', scripts.length > 0, `${scripts.length} 个脚本`)

const manifestLink = document.querySelector('link[rel="manifest"]')
check('manifest 声明存在', Boolean(manifestLink), manifestLink?.getAttribute('href') ?? '')

return {
  results,
  url: location.href,
  h1: h1?.textContent ?? '',
  imgCount: imgs.length,
  bodySample: document.body.innerText.slice(0, 200),
}
