import { useQuery } from '@tanstack/react-query'
import { getTodayFocus } from '@/db'
import { useUserStore } from '@/stores'

/** 首页「今日专注」数据读取；由 TanStack Query 统一管理加载与错误状态。 */
export function useTodayFocus() {
  const scopeId = useUserStore((state) => state.scopeId)

  return useQuery({
    queryKey: ['today-focus', scopeId],
    queryFn: () => getTodayFocus(scopeId),
    enabled: Boolean(scopeId),
    staleTime: 30_000,
  })
}
