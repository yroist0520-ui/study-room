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
      <div className="pop-in w-full max-w-sm rounded-3xl border border-line bg-card p-7 text-ink shadow-float">
        <p className="text-xs font-medium text-ink/55">
          {completion.sessionType === 'focus' ? '专注完成' : '休息完成'}
        </p>
        <p className="mt-4 font-editorial text-4xl leading-none tabular-nums">
          {Math.floor(completion.durationSec / 60)} 分 {completion.durationSec % 60} 秒
        </p>
        <p className="mt-3 font-cn-serif text-sm text-ink/60">
          {completion.sessionType === 'focus' ? '这一段专注已经真实保存。' : '休息结束，可以开始下一轮。'}
        </p>
        {soundBlocked && <p className="mt-2 text-xs text-ink/50">浏览器阻止了提示音，已改用视觉提醒。</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              dismiss()
              if (completion.sessionType === 'focus') enterBreak()
              else skipBreak()
            }}
            className="press min-h-[44px] rounded-full bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {completion.sessionType === 'focus' ? '进入休息' : '开始下一轮专注'}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="press min-h-[44px] rounded-full border border-line px-5 text-sm text-ink/60 transition-colors hover:border-accent hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
