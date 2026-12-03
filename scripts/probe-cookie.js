// 检查 cookie 与资源加载状态
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

check('cookie 已启用', navigator.cookieEnabled, String(navigator.cookieEnabled))
check('当前 URL', location.href, location.href)

const entries = performance.getEntriesByType('resource')
const jsEntries = entries.filter((e) => e.name.includes('/assets/'))
check('资源条目数', jsEntries.length, String(jsEntries.length))
check(
  '资源列表',
  jsEntries.slice(0, 8).map((e) => e.name.split('/').pop()).join(', '),
  jsEntries.slice(0, 8).map((e) => e.name.split('/').pop()).join(', '),
)

// 主动 fetch 一个 chunk 看看能否成功
let fetchStatus = 'n/a'
try {
  const res = await fetch('/assets/react-7r5R4G3X.js')
  fetchStatus = `${res.status} ${res.headers.get('content-type')}`
} catch (e) {
  fetchStatus = `ERR ${e.message}`
}
check('主动 fetch chunk', fetchStatus.startsWith('200'), fetchStatus)

const root = document.querySelector('#root')
check('root 内容长度', (root?.innerHTML.length ?? 0) > 0, String(root?.innerHTML.length ?? 0))
check('body 文本', document.body.innerText.slice(0, 100), document.body.innerText.slice(0, 100))

return results
