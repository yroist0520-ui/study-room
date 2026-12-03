import { CloudOff, RefreshCw } from 'lucide-react'
import { usePwaStore } from '@/stores/pwaStore'

/**
 * 离线状态横幅。
 *
 * 断网时明确告知：本地功能照常可用、数据不会丢失、联网后会自动同步。
 * 不做「阻断式」提示 —— 离线不是错误状态，只是一个需要如实告知的状态。
 */
export function OfflineBanner({ className = '' }: { className?: string }) {
  const status = usePwaStore((state) => state.networkStatus)

  if (status === 'ONLINE') return null

  const reconnecting = status === 'RECONNECTING'

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2.5 rounded-none border px-3 py-2 text-[11px] shadow-sm ${
        reconnecting
          ? 'border-sky-700/25 bg-sky-50 text-sky-900'
          : 'border-amber-700/25 bg-amber-50 text-amber-900'
      } ${className}`}
    >
      {reconnecting ? (
        <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="min-w-0 leading-relaxed">
        {reconnecting
          ? '正在重新连接并同步本地数据…'
          : '当前离线：本地功能照常可用，数据会先保存在这台设备，联网后自动同步。'}
      </span>
    </div>
  )
}
