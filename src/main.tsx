import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App, AppProviders } from '@/app'
import { useUserStore } from '@/stores'
import '@/styles/index.css'

// 首屏渲染前恢复游客身份，保证任何页面首次读取 guestId 时都已有稳定值。
useUserStore.getState().initialize()

const container = document.getElementById('root')
if (!container) {
  throw new Error('未找到 #root 挂载节点')
}

createRoot(container).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
)
