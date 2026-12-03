import { useTimerStore } from '@/stores'

const primaryClass =
  'press min-h-[46px] rounded-full bg-accent px-6 text-sm font-medium text-white transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-30'
const actionClass =
  'press min-h-[46px] rounded-full border border-line px-6 text-sm text-ink/70 transition-colors hover:border-accent hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-30'

export function TimerControls() {
  const snapshot = useTimerStore((state) => state.snapshot)
  const start = useTimerStore((state) => state.start)
  const pause = useTimerStore((state) => state.pause)
  const resume = useTimerStore((state) => state.resume)
  const abandon = useTimerStore((state) => state.abandon)
  const complete = useTimerStore((state) => state.complete)
  const enterBreak = useTimerStore((state) => state.enterBreak)
  const skipBreak = useTimerStore((state) => state.skipBreak)

  const status = snapshot?.status ?? 'idle'
  const isBreak = snapshot?.sessionType === 'break'
  const idle = status === 'idle' || status === 'interrupted' || status === 'completed'

  return (
    <div className="flex flex-wrap gap-2">
      {idle && (
        <button type="button" className={primaryClass} onClick={start}>
          {status === 'interrupted' || status === 'completed' ? '再次开始专注' : '开始专注'}
        </button>
      )}
      {status === 'running' && (
        <button type="button" className={actionClass} onClick={pause}>
          暂停
        </button>
      )}
      {status === 'paused' && (
        <button type="button" className={primaryClass} onClick={resume}>
          继续
        </button>
      )}
      {(status === 'running' || status === 'paused') && (
        <>
          <button type="button" className={actionClass} onClick={complete}>
            结束专注
          </button>
          <button type="button" className={actionClass} onClick={abandon}>
            放弃本次
          </button>
        </>
      )}
      {!isBreak && status === 'completed' && (
        <button type="button" className={actionClass} onClick={enterBreak}>
          进入休息
        </button>
      )}
      {isBreak && (status === 'completed' || status === 'idle' || status === 'running' || status === 'paused') && (
        <button type="button" className={actionClass} onClick={skipBreak}>
          跳过休息
        </button>
      )}
    </div>
  )
}
