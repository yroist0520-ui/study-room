import { useTimerStore } from '@/stores'

/** 完成提醒；即使计时面板已关闭，也会在自习室中显示。 */
export function TimerCompletionDialog() {
  const completion = useTimerStore((state) => state.completion)
  const soundBlocked = useTimerStore((state) => state.soundBlocked)
  const dismiss = useTimerStore((state) => state.dismissCompletion)
  const enterBreak = useTimerStore((state) => state.enterBreak)
  const skipBreak = useTimerStore((state) => state.skipBreak)

  if (!completion) return null

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-5" role="dialog" aria-modal="true" aria-label="计时完成">
      <div className="w-full max-w-sm border border-white/20 bg-[#1b1c1a] p-7 text-white">
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/45">
          {completion.sessionType === 'focus' ? 'Focus complete' : 'Break complete'}
        </p>
        <p className="mt-4 font-editorial text-4xl leading-none">
          {Math.floor(completion.durationSec / 60)}m {completion.durationSec % 60}s
        </p>
        <p className="mt-3 font-cn-serif text-sm text-white/55">
          {completion.sessionType === 'focus' ? '这一段专注已经真实保存。' : '休息结束，可以开始下一轮。'}
        </p>
        {soundBlocked && <p className="mt-2 text-xs text-white/45">浏览器阻止了提示音，已改用视觉提醒。</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              dismiss()
              if (completion.sessionType === 'focus') enterBreak()
              else skipBreak()
            }}
            className="min-h-[44px] border border-white/50 px-4 text-[10px] uppercase tracking-[0.16em]"
          >
            {completion.sessionType === 'focus' ? 'Enter break' : 'Next focus'}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-[44px] border border-white/25 px-4 text-[10px] uppercase tracking-[0.16em] text-white/65"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
