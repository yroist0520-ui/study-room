// 验证线上 Supabase 注册流程
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

await new Promise((r) => setTimeout(r, 3000))

// 进入注册页
location.href = '/study-room/register'
await new Promise((r) => setTimeout(r, 4000))

check('注册页渲染', document.body.innerText.includes('注册') || document.body.innerText.includes('Register'), document.body.innerText.slice(0, 100))

const inputs = Array.from(document.querySelectorAll('input'))
check('表单字段存在', inputs.length >= 2, `${inputs.length} 个输入框`)

// 检查 Supabase 连接状态（个人中心会显示）
const supaConfigured = await (async () => {
  try {
    // 从页面里找连接状态文本
    return document.body.innerText.includes('云端') || document.body.innerText.includes('Supabase')
  } catch { return false }
})()
check('页面包含云端相关文案', supaConfigured, String(supaConfigured))

return { results, url: location.href, text: document.body.innerText.slice(0, 400) }
