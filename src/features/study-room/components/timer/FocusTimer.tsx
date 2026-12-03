import { formatTime } from '@/services/timer/timerEngine'
import { useTimerStore } from '@/stores'

export function FocusTimer() {
  const snapshot = useTimerStore((state) => state.snapshot)
  const remainingSec = useTimerStore((state) => state.remainingSec)
  const elapsedSec = useTimerStore((state) => state.elapsedSec)
  const modeId = useTimerStore((state) => state.settings.modeId)

  const countUp = modeId === 'countup' || snapshot?.targetSeconds === 0
  const display = countUp ? elapsedSec : remainingSec
  const status = snapshot?.status ?? 'idle'

  return (
    <div className="text-center">
      <p className="text-[10px] uppercase tracking-[0.3em] text-white/40">
        {snapshot?.sessionType === 'break' ? 'BREAK SESSION' : 'FOCUS SESSION'}
      </p>
      <p className="mt-3 font-editorial text-6xl leading-none tabular-nums text-white sm:text-7xl" aria-live="off">
        {formatTime(display)}
      </p>
      <p className="mt-3 text-[10px] uppercase tracking-[0.2em] text-white/40">
        {countUp ? 'Counting up' : status === 'paused' ? 'Paused' : status === 'running' ? 'In progress' : status}
      </p>
    </div>
  )
}
