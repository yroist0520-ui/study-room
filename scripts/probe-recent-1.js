// 阶段 1：进入场景详情页，验证最近浏览被记录
const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
}

const detailH1 = document.querySelector('h1')
check('详情页渲染成功', detailH1?.textContent.includes('Rainy Window'), detailH1?.textContent ?? '')

const guestId = localStorage.getItem('study-room:guest-id')
check('设备游客 ID 存在', Boolean(guestId), guestId ?? 'null')

const recentRaw = localStorage.getItem('study-room:recent-scenes:' + guestId)
check('最近浏览已记录', Boolean(recentRaw && recentRaw.includes('rainy-window')), recentRaw ?? 'null')

return results
