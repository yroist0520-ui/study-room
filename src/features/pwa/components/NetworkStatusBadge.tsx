import { usePwaStore } from '@/stores/pwaStore'
import type { NetworkStatus } from '@/stores/pwaStore'

const STATUS_META: Record<NetworkStatus, { label: string; hint: string; className: string }> = {
  ONLINE: {
    label: '在线',
    hint: '已连接网络，云端同步可用',
    className: 'bg-sage text-accent-deep',
  },
  OFFLINE: {
    label: '离线',
    hint: '当前离线。数据仍会保存在本机，联网后自动同步。',
    className: 'bg-cream text-ink',
  },
  RECONNECTING: {
    label: '正在重连',
    hint: '正在重新连接并同步本地数据…',
    className: 'bg-mist text-ink',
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
      className={`flex flex-col gap-1 rounded-xl border border-line px-3 py-2 ${meta.className} ${className}`}
      role="status"
      aria-live="polite"
    >
      <span className="flex items-center gap-2 text-xs font-medium">
        <span
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            status === 'ONLINE'
              ? 'bg-accent-deep'
              : status === 'RECONNECTING'
                ? 'animate-pulse bg-accent-deep'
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
