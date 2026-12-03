import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App, AppProviders } from '@/app'
import { ROUTER_BASENAME } from '@/config/basePath'
import { useUserStore } from '@/stores'
import '@/styles/index.css'

/** 404 回退时暂存原始路径的键。 */
const REDIRECT_PATH_KEY = 'study-room:redirect-path'

/**
 * 读取并清理 404 回退暂存的路径。
 *
 * GitHub Pages 没有 rewrite 规则，深层路由会落到 404.html；
 * 404.html 把原始路径存进 sessionStorage 后跳回根路径，这里负责还原。
 */
function consumeRedirectPath(): string | null {
  try {
    const stored = window.sessionStorage.getItem(REDIRECT_PATH_KEY)
    if (!stored) return null
    window.sessionStorage.removeItem(REDIRECT_PATH_KEY)
    return stored
  } catch {
    return null
  }
}

/**
 * 把暂存的路径写回地址栏。
 *
 * 必须在 React Router 挂载**之前**执行：
 * BrowserRouter 在挂载时读取 location，晚一步就会用错误的路径初始化。
 */
function restoreRedirectPath(): void {
  const redirectPath = consumeRedirectPath()
  if (!redirectPath) return
  try {
    // 用 replaceState 而不是 push，避免在历史记录里留下 404 这一页。
    window.history.replaceState(null, '', redirectPath)
  } catch {
    // 忽略：还原失败时停留在根路径，应用仍可正常使用。
  }
}

// 首屏渲染前恢复游客身份，保证任何页面首次读取 scopeId 时都已有稳定值。
useUserStore.getState().initialize()

// 路由初始化前还原 404 回退前的真实地址。
restoreRedirectPath()

const container = document.getElementById('root')
if (!container) {
  throw new Error('未找到 #root 挂载节点')
}

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={ROUTER_BASENAME}>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
)
