// 把主题设为深色并刷新，供截图使用
const guestId = localStorage.getItem('study-room:guest-id')
const req = indexedDB.open('study-room-db')
await new Promise((resolve) => {
  req.onsuccess = () => {
    const d = req.result
    const tx = d.transaction('userPreferences', 'readwrite')
    const store = tx.objectStore('userPreferences')
    const g = store.get(guestId)
    g.onsuccess = () => {
      const rec = g.result || {
        id: guestId, guestId, theme: 'light', locale: 'zh-CN', ambienceEnabled: true,
        soundVolume: 0.6, reduceMotion: false, ambienceId: null, ambienceVolume: 0.5,
        musicId: null, musicVolume: 0.45, dailyGoalMinutes: 120,
        createdAt: Date.now(), updatedAt: Date.now(),
      }
      rec.theme = 'dark'
      store.put(rec)
      resolve()
    }
    g.onerror = () => resolve()
    tx.oncomplete = () => resolve()
  }
  req.onerror = () => resolve()
})
return { ok: true, guestId }
