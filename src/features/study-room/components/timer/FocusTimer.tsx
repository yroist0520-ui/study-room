import { formatTime } from '@/services/timer/timerEngine'
import { useTimerStore } from '@/stores'

const statusLabels: Record<string, string> = {
  idle: '准备开始',
  interrupted: '已中断',
  completed: '已完成',
}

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
      <p className="font-cn-serif text-sm tracking-wide text-ink/60">
        {snapshot?.sessionType === 'break' ? '休息中' : '专注中'}
      </p>
      <p className="mt-3 font-editorial text-6xl leading-none tabular-nums text-ink sm:text-7xl" aria-live="off">
        {formatTime(display)}
      </p>
      <p className="mt-3 text-xs text-ink/55">
        {countUp ? '自由正计时中' : status === 'paused' ? '已暂停' : status === 'running' ? '专注进行中' : statusLabels[status] ?? '准备开始'}
      </p>
    </div>
  )
}
