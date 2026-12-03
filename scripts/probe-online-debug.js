// 诊断线上卡在加载态的原因
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

await new Promise((r) => setTimeout(r, 4000))

const root = document.querySelector('#root')
check('React 已挂载', Boolean(root?.children.length), String(root?.children.length ?? 0))
check('页面文本', document.body.innerText.slice(0, 300), document.body.innerText.slice(0, 300))

// 检查动态 chunk 是否加载成功
const scripts = Array.from(document.querySelectorAll('script[src]')).map((s) => s.src)
check('入口脚本:', scripts.join(','), scripts.join(','))

// 检查 performance 里失败的资源
const entries = performance.getEntriesByType('resource')
const failed = entries.filter((e) => e.responseStatus && e.responseStatus >= 400)
check('失败资源数', failed.length === 0, failed.map((f) => `${f.responseStatus} ${f.name}`).slice(0, 5).join(' | '))

// 检查 IndexedDB 是否可用
let idbOk = false
try {
  idbOk = Boolean(window.indexedDB)
  const req = indexedDB.open('study-room-db')
  await new Promise((resolve) => {
    req.onsuccess = () => resolve()
    req.onerror = () => resolve()
    setTimeout(resolve, 2000)
  })
  check('IndexedDB 打开', req.result?.name === 'study-room-db', String(req.result?.name ?? 'failed'))
} catch (e) {
  check('IndexedDB 可用', false, String(e))
}

return results
