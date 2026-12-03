// 只读验证：线上 Supabase 客户端是否成功初始化、连接状态提示
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

await new Promise((r) => setTimeout(r, 6000))

const body = document.body.innerText

check('个人中心已渲染', body.includes('Guest Mode') || body.includes('ACCOUNT'), body.slice(0, 80))

// 查找连接状态文案（ProfilePage 会显示 Supabase 连接检测结果）
const hasCloudHint = body.includes('云端') || body.includes('云同步') || body.includes('Supabase')
check('页面包含云同步相关文案', hasCloudHint, String(hasCloudHint))

// 提取连接状态相关文本
const lines = body.split('\n').filter((l) =>
  /云端|同步|Supabase|连接|已连接|未配置|游客/.test(l),
)
check('连接状态文本', lines.join(' | ').slice(0, 200), lines.join(' | ').slice(0, 200))

return results
