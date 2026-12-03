import { useEffect } from 'react'
import { useUserStore } from '@/stores/userStore'
import { usePreferencesStore } from '@/stores/preferencesStore'

/**
 * 把主题偏好应用到文档根元素。
 *
 * 通过 `data-theme` 属性 + CSS 变量覆盖实现，不重建 DOM，
 * 因此切换主题不会丢失滚动位置与正在运行的计时状态。
 *
 * 主题取值：
 * - `light`：固定浅色
 * - `dark`：固定深色
 * - `system`：跟随操作系统（`prefers-color-scheme`）
 */
export type ThemePreference = 'light' | 'dark' | 'system'

/** 系统主题变化监听（跟随 system 时才需要）。 */
function resolveSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** 计算最终应生效的主题（system 会被解析成 light 或 dark）。 */
export function resolveEffectiveTheme(theme: ThemePreference): 'light' | 'dark' {
  if (theme === 'system') return resolveSystemTheme()
  return theme
}

/** 把主题写入文档根元素。 */
export function applyTheme(theme: ThemePreference): void {
  if (typeof document === 'undefined') return
  const effective = resolveEffectiveTheme(theme)
  const root = document.documentElement
  root.dataset.theme = effective
  root.style.colorScheme = effective
}

/**
 * 全局主题与「减少动效」应用。
 *
 * 在 App 根节点调用一次，作用域变化（切换账号）时会重新读取对应账号的偏好。
 */
export function useThemePreference(): void {
  const scopeId = useUserStore((state) => state.scopeId)
  const theme = usePreferencesStore((state) => state.preferences?.theme ?? 'light')
  const reduceMotion = usePreferencesStore((state) => state.preferences?.reduceMotion ?? false)

  useEffect(() => {
    if (!scopeId) return
    applyTheme(theme)

    // 跟随系统时，系统主题变化需要实时反映。
    if (theme !== 'system') return
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return

    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [scopeId, theme])

  useEffect(() => {
    if (typeof document === 'undefined') return
    // 用 data 属性表达「用户要求减少动效」，CSS 侧据此关闭过渡与动画。
    document.documentElement.dataset.reduceMotion = reduceMotion ? 'true' : 'false'
  }, [reduceMotion])
}
