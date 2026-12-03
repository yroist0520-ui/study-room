// 读取错误监测记录
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

await new Promise((r) => setTimeout(r, 3000))

const raw = sessionStorage.getItem('study-room:error-log')
let records = []
try {
  records = JSON.parse(raw || '[]')
} catch (e) {
  records = [{ message: `parse failed: ${e.message}` }]
}

check('错误记录数', records.length, String(records.length))
check('错误详情', records.slice(0, 5).map((r) => `${r.type}: ${r.message}`).join(' | '), records.slice(0, 5).map((r) => `${r.type}: ${r.message}`).join(' | '))

const allScripts = Array.from(document.scripts).map((s) => ({ src: s.src, type: s.type }))
check('脚本标签', JSON.stringify(allScripts), JSON.stringify(allScripts))

return results
