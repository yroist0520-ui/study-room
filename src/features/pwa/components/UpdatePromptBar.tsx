import { useState } from 'react'
import { RefreshCw, X } from 'lucide-react'
import { applyUpdate } from '@/hooks/usePwaRuntime'
import { usePwaStore } from '@/stores/pwaStore'

/**
 * 新版本提示。
 *
 * Service Worker 采用 prompt 更新策略：新版本下载完成后不会自动接管页面，
 * 而是等待用户确认。这样用户可以先完成当前的学习操作再更新。
 *
 * 提示条可关闭，关闭后不强制更新（下次加载仍会提示）。
 */
export function UpdatePromptBar({ className = '' }: { className?: string }) {
  const hasUpdateAvailable = usePwaStore((state) => state.hasUpdateAvailable)
  const [dismissed, setDismissed] = useState(false)
  const [applying, setApplying] = useState(false)

  if (!hasUpdateAvailable || dismissed) return null

  const handleUpdate = async () => {
    setApplying(true)
    await applyUpdate()
    // applyUpdate 会在 SW 接管后刷新页面；这里不重置状态。
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-3 rounded-xl border border-line bg-card/95 px-4 py-3 shadow-soft backdrop-blur ${className}`}
    >
      <p className="min-w-0 flex-1 text-[11px] leading-relaxed text-ink">
        新版本已准备好。你可以先完成当前的学习，再更新应用。
      </p>
      <button
        type="button"
        onClick={handleUpdate}
        disabled={applying}
        className="press inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white shadow-soft transition-colors hover:bg-accent-deep disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${applying ? 'animate-spin' : ''}`} aria-hidden="true" />
        {applying ? '更新中' : '立即更新'}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="稍后再说"
        className="shrink-0 p-1.5 text-muted transition-colors hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}
