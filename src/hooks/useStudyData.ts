import { useQuery } from '@tanstack/react-query'
import { getHistory, getTasks } from '@/db'
import { useUserStore } from '@/stores'

export function useTasks() {
  const scopeId = useUserStore((state) => state.scopeId)
  return useQuery({
    queryKey: ['tasks', scopeId],
    queryFn: () => getTasks(scopeId),
    enabled: Boolean(scopeId),
  })
}

export function useHistory(dateKey?: string) {
  const scopeId = useUserStore((state) => state.scopeId)
  return useQuery({
    queryKey: ['history', scopeId, dateKey ?? 'all'],
    queryFn: () => getHistory(scopeId, dateKey),
    enabled: Boolean(scopeId),
  })
}
