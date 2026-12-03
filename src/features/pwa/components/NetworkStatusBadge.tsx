import { usePwaStore } from '@/stores/pwaStore'
import type { NetworkStatus } from '@/stores/pwaStore'

const STATUS_META: Record<NetworkStatus, { label: string; hint: string; className: string }> = {
  ONLINE: {
    label: 'ONLINE',
    hint: '已连接网络，云端同步可用',
    className: 'border-emerald-700/30 bg-emerald-50 text-emerald-800',
  },
  OFFLINE: {
    label: 'OFFLINE',
    hint: '当前离线。数据仍会保存在本机，联网后自动同步。',
    className: 'border-amber-700/30 bg-amber-50 text-amber-900',
  },
  RECONNECTING: {
    label: 'RECONNECTING',
    hint: '正在重新连接并同步本地数据…',
    className: 'border-sky-700/30 bg-sky-50 text-sky-900',
  },
}

interface NetworkStatusBadgeProps {
  /** 是否展示说明文字 */
  showHint?: boolean
  className?: string
}

/**
 * 网络状态徽章。
 *
 * 离线时明确告知「数据仍保存在本机」，避免用户误以为操作会丢失；
 * 恢复联网时进入 RECONNECTING，提示正在同步。
 */
export function NetworkStatusBadge({ showHint = false, className = '' }: NetworkStatusBadgeProps) {
  const status = usePwaStore((state) => state.networkStatus)
  const meta = STATUS_META[status]

  return (
    <div
      className={`flex flex-col gap-1 rounded-none border px-3 py-2 ${meta.className} ${className}`}
      role="status"
      aria-live="polite"
    >
      <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em]">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            status === 'ONLINE'
              ? 'bg-emerald-600'
              : status === 'RECONNECTING'
                ? 'animate-pulse bg-sky-600'
                : 'bg-amber-600'
          }`}
          aria-hidden="true"
        />
        {meta.label}
      </span>
      {showHint && <span className="text-[11px] leading-relaxed opacity-80">{meta.hint}</span>}
    </div>
  )
}
