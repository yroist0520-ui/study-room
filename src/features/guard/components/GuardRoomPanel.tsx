import { Link } from 'react-router-dom'
import { Pause, Play, ShieldCheck } from 'lucide-react'
import { useGuardStore } from '@/stores'
import { GUARD_LEVEL_DEFAULTS } from '@/types'

function formatRelative(timestamp: number): string {
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000))
  if (seconds < 60) return `${seconds} 秒前`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} 分钟前`
  return `${Math.round(minutes / 60)} 小时前`
}

/**
 * 自习室内的监督官面板。
 * 只展示真实状态，不遮挡主要场景，也不干预计时器、任务与人物。
 */
export function GuardRoomPanel() {
  const enabled = useGuardStore((state) => state.enabled)
  const level = useGuardStore((state) => state.level)
  const isPageVisible = useGuardStore((state) => state.isPageVisible)
  const isWindowFocused = useGuardStore((state) => state.isWindowFocused)
  const lastInteractionAt = useGuardStore((state) => state.lastInteractionAt)
  const idleDuration = useGuardStore((state) => state.idleDuration)
  const isPaused = useGuardStore((state) => state.isPaused)
  const pausedUntil = useGuardStore((state) => state.pausedUntil)
  const pauseFor = useGuardStore((state) => state.pauseFor)
  const resume = useGuardStore((state) => state.resume)
  const refreshIdleDuration = useGuardStore((state) => state.refreshIdleDuration)

  const lastInteraction = Math.max(lastInteractionAt, Date.now() - idleDuration * 1000)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-white/70" aria-hidden="true" />
        <span className="text-sm text-white">
          {enabled ? '监督官运行中' : '监督官已关闭'}
          {isPaused ? ' · 已暂停' : ''}
        </span>
      </div>

      <dl className="space-y-2 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-white/50">监督等级</dt>
          <dd className="text-white/85">
            {GUARD_LEVEL_DEFAULTS[level].label} · {GUARD_LEVEL_DEFAULTS[level].idleIntervalMinutes} 分钟
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-white/50">页面可见</dt>
          <dd className="text-white/85">{isPageVisible ? '可见' : '已隐藏'}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-white/50">窗口焦点</dt>
          <dd className="text-white/85">{isWindowFocused ? '已聚焦' : '已失焦'}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-white/50">最后交互</dt>
          <dd className="text-white/85">{formatRelative(lastInteraction)}</dd>
        </div>
      </dl>

      <div className="flex flex-col items-start gap-2">
        {isPaused ? (
          <>
            <button
              type="button"
              onClick={resume}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/40 px-4 text-xs text-white transition-colors hover:bg-white/10 press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              恢复提醒
            </button>
            {pausedUntil && (
              <span className="text-[10px] text-white/45">
                约 {Math.max(0, Math.ceil((pausedUntil - Date.now()) / 60000))} 分钟后自动恢复
              </span>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => pauseFor(15)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 px-4 text-xs text-white/70 transition-colors hover:bg-white/10 hover:text-white press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            暂停 15 分钟
          </button>
        )}

        <button
          type="button"
          onClick={refreshIdleDuration}
          className="inline-flex min-h-[40px] items-center rounded-full border border-white/20 px-3 text-xs text-white/45 transition-colors hover:bg-white/10 hover:text-white/70 press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          刷新无交互时长
        </button>

        <Link
          to="/guard"
          className="inline-flex min-h-[44px] items-center rounded-full border border-white/40 px-4 text-sm text-white transition-colors hover:bg-white/10 press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          前往监督官设置页
        </Link>
      </div>
    </div>
  )
}
