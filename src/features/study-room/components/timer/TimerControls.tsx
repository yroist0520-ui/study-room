import { useTimerStore } from '@/stores'

const actionClass =
  'min-h-[46px] border border-white/35 px-4 text-[10px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-white/10 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-30'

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
        <button type="button" className={actionClass} onClick={start}>
          {status === 'interrupted' || status === 'completed' ? 'Start again' : 'Start'}
        </button>
      )}
      {status === 'running' && (
        <button type="button" className={actionClass} onClick={pause}>
          Pause
        </button>
      )}
      {status === 'paused' && (
        <button type="button" className={actionClass} onClick={resume}>
          Continue
        </button>
      )}
      {(status === 'running' || status === 'paused') && (
        <>
          <button type="button" className={actionClass} onClick={complete}>
            Complete
          </button>
          <button type="button" className={actionClass} onClick={abandon}>
            Abandon
          </button>
        </>
      )}
      {!isBreak && status === 'completed' && (
        <button type="button" className={actionClass} onClick={enterBreak}>
          Enter break
        </button>
      )}
      {isBreak && (status === 'completed' || status === 'idle' || status === 'running' || status === 'paused') && (
        <button type="button" className={actionClass} onClick={skipBreak}>
          Skip break
        </button>
      )}
    </div>
  )
}
