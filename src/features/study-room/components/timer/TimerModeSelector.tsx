import { useState } from 'react'
import { useTimerStore } from '@/stores'
import type { TimerModeId } from '@/types'

const modes: Array<{ id: TimerModeId; label: string; detail: string }> = [
  { id: 'preset-25-5', label: '25 / 5', detail: '经典' },
  { id: 'preset-50-10', label: '50 / 10', detail: '深度专注' },
  { id: 'preset-90-20', label: '90 / 20', detail: '长时专注' },
  { id: 'custom', label: '自定义', detail: '按你的节奏' },
  { id: 'countup', label: '正计时', detail: '不限时长' },
]

const buttonClass = (active: boolean) =>
  `press min-h-[44px] rounded-full border px-2 py-2 text-xs transition-colors ${
    active
      ? 'border-accent bg-accent text-white'
      : 'border-line text-ink/65 hover:border-accent hover:bg-sage hover:text-ink'
  } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`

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
      <p className="text-xs font-medium text-ink/60">专注模式</p>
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
            <span className={`mt-1 block text-[10px] ${modeId === mode.id ? 'text-white/75' : 'text-ink/45'}`}>
              {mode.detail}
            </span>
          </button>
        ))}
      </div>

      {modeId === 'custom' && (
        <div className="mt-3 space-y-2 border-t border-line pt-3">
          <label className="flex items-center justify-between gap-3 text-xs text-ink/60">
            专注分钟
            <input
              type="number"
              min={1}
              max={240}
              value={customFocus}
              onChange={(event) => setCustomFocus(event.target.value)}
              className="w-20 rounded-lg border border-line bg-transparent px-2 py-1 text-right text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-ink/60">
            休息分钟
            <input
              type="number"
              min={1}
              max={240}
              value={customBreak}
              onChange={(event) => setCustomBreak(event.target.value)}
              className="w-20 rounded-lg border border-line bg-transparent px-2 py-1 text-right text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <button
            type="button"
            onClick={applyCustom}
            className="press min-h-[40px] w-full rounded-full bg-accent text-sm font-medium text-white transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            应用自定义时长
          </button>
        </div>
      )}

      {modeId !== 'countup' && (
        <div className="mt-3 flex flex-wrap gap-4 border-t border-line pt-3">
          <label className="flex items-center gap-2 text-xs text-ink/60">
            <input
              type="checkbox"
              checked={autoStartBreak}
              onChange={(event) => updateSettings({ autoStartBreak: event.target.checked })}
              className="h-4 w-4 accent-accent"
            />
            自动进入休息
          </label>
          <label className="flex items-center gap-2 text-xs text-ink/60">
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(event) => updateSettings({ soundEnabled: event.target.checked })}
              className="h-4 w-4 accent-accent"
            />
            结束提示音
          </label>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  )
}
