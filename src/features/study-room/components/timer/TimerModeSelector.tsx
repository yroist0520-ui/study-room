import { useState } from 'react'
import { useTimerStore } from '@/stores'
import type { TimerModeId } from '@/types'

const modes: Array<{ id: TimerModeId; label: string; detail: string }> = [
  { id: 'preset-25-5', label: '25 / 5', detail: 'Classic' },
  { id: 'preset-50-10', label: '50 / 10', detail: 'Deep' },
  { id: 'preset-90-20', label: '90 / 20', detail: 'Long' },
  { id: 'custom', label: 'Custom', detail: 'Your own' },
  { id: 'countup', label: 'Count up', detail: 'Open-ended' },
]

const buttonClass = (active: boolean) =>
  `min-h-[44px] border px-2 py-2 text-[10px] uppercase tracking-[0.1em] transition-colors ${
    active ? 'border-white/70 bg-white/15 text-white' : 'border-white/20 text-white/55 hover:text-white'
  } focus-visible:outline focus-visible:outline-2 focus-visible:outline-white`

export function TimerModeSelector() {
  const modeId = useTimerStore((state) => state.settings.modeId)
  const focusMinutes = useTimerStore((state) => state.settings.focusMinutes)
  const breakMinutes = useTimerStore((state) => state.settings.breakMinutes)
  const autoStartBreak = useTimerStore((state) => state.settings.autoStartBreak)
  const soundEnabled = useTimerStore((state) => state.settings.soundEnabled)
  const setMode = useTimerStore((state) => state.setMode)
  const setCustomMinutes = useTimerStore((state) => state.setCustomMinutes)
  const updateSettings = useTimerStore((state) => state.updateSettings)

  const [customFocus, setCustomFocus] = useState(String(focusMinutes))
  const [customBreak, setCustomBreak] = useState(String(breakMinutes))
  const [error, setError] = useState<string | null>(null)

  const applyCustom = () => {
    try {
      setCustomMinutes(Number(customFocus), Number(customBreak))
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '时间设置无效')
    }
  }

  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Session mode</p>
      <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {modes.map((mode) => (
          <button
            key={mode.id}
            type="button"
            onClick={() => setMode(mode.id)}
            className={buttonClass(modeId === mode.id)}
            aria-pressed={modeId === mode.id}
          >
            <span className="block">{mode.label}</span>
            <span className="mt-1 block text-[9px] normal-case tracking-normal text-white/35">{mode.detail}</span>
          </button>
        ))}
      </div>

      {modeId === 'custom' && (
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          <label className="flex items-center justify-between gap-3 text-xs text-white/60">
            专注分钟
            <input
              type="number"
              min={1}
              max={240}
              value={customFocus}
              onChange={(event) => setCustomFocus(event.target.value)}
              className="w-20 border border-white/25 bg-transparent px-2 py-1 text-right text-white"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-white/60">
            休息分钟
            <input
              type="number"
              min={1}
              max={240}
              value={customBreak}
              onChange={(event) => setCustomBreak(event.target.value)}
              className="w-20 border border-white/25 bg-transparent px-2 py-1 text-right text-white"
            />
          </label>
          <button
            type="button"
            onClick={applyCustom}
            className="min-h-[40px] w-full border border-white/40 text-[10px] uppercase tracking-[0.16em] text-white hover:bg-white/10"
          >
            Apply custom time
          </button>
        </div>
      )}

      {modeId !== 'countup' && (
        <div className="mt-3 flex flex-wrap gap-4 border-t border-white/10 pt-3">
          <label className="flex items-center gap-2 text-xs text-white/60">
            <input
              type="checkbox"
              checked={autoStartBreak}
              onChange={(event) => updateSettings({ autoStartBreak: event.target.checked })}
              className="h-4 w-4 accent-white"
            />
            自动进入休息
          </label>
          <label className="flex items-center gap-2 text-xs text-white/60">
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(event) => updateSettings({ soundEnabled: event.target.checked })}
              className="h-4 w-4 accent-white"
            />
            结束提示音
          </label>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
    </div>
  )
}
