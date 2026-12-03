import { useEffect } from 'react'
import { useAuthStore } from '@/features/auth/store/authStore'

/**
 * 账号状态初始化。
 *
 * 负责：注册 Supabase 的 Auth 监听器、恢复刷新前的登录状态。
 * 约束：
 * - 监听器只注册一次（authStore 内部保证），组件重渲染不会重复注册。
 * - 初始化完成前 isLoading 为 true，此时应用不应做登录态重定向。
 * - 未配置 Supabase 时直接标记完成，保持游客模式。
 */
export function useAuthBootstrap(): void {
  const initialize = useAuthStore((state) => state.initialize)

  useEffect(() => {
    void initialize()
  }, [initialize])
}
