// 探索页截图
const results = []
const scenes = ['library', 'university-library', 'classroom', 'coffee-house', 'rainy-window', 'forest-cabin', 'night-study']

// 制造一些收藏与最近浏览数据，让截图更接近真实使用状态
const guestId = localStorage.getItem('study-room:guest-id')
if (guestId) {
  localStorage.setItem('study-room:recent-scenes:' + guestId, JSON.stringify(['rainy-window', 'classroom']))
}

// 收藏三个场景
await new Promise((resolve) => {
  const req = indexedDB.open('study-room-db')
  req.onsuccess = () => {
    const d = req.result
    const tx = d.transaction('sceneFavorites', 'readwrite')
    const store = tx.objectStore('sceneFavorites')
    for (const s of ['library', 'university-library', 'rainy-window']) {
      store.put({ id: `${guestId}::${s}`, guestId, sceneId: s, createdAt: Date.now() })
    }
    tx.oncomplete = resolve
    tx.onerror = resolve
  }
  req.onerror = resolve
})

await new Promise((r) => setTimeout(r, 400))

return {
  ok: true,
  guestId,
  cards: document.querySelectorAll('article').length,
}
