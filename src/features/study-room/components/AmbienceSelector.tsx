import { useEffect } from 'react'
import { ambienceTracks } from '@/services/audio/assets'
import { useAmbienceStore } from '@/stores'

export function AmbienceSelector() {
  const selectedId = useAmbienceStore((state) => state.selectedId)
  const playing = useAmbienceStore((state) => state.playing)
  const volume = useAmbienceStore((state) => state.volume)
  const select = useAmbienceStore((state) => state.select)
  const toggle = useAmbienceStore((state) => state.toggle)
  const setVolume = useAmbienceStore((state) => state.setVolume)

  // 首次打开面板时默认选中第一首，避免「播放」按钮因未选择而一直处于禁用态。
  useEffect(() => {
    if (!selectedId && ambienceTracks.length > 0) {
      select(ambienceTracks[0]!.id)
    }
  }, [selectedId, select])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {ambienceTracks.map((track) => {
          const active = selectedId === track.id
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => select(track.id)}
              aria-pressed={active}
              className={`press min-h-[44px] rounded-full border px-3 text-xs transition-colors ${
                active
                  ? 'border-accent bg-accent text-white'
                  : 'border-line text-ink/65 hover:border-accent hover:bg-sage hover:text-ink'
              } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
            >
              {track.name}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => void toggle()}
        disabled={!selectedId}
        className="press min-h-[44px] w-full rounded-full bg-accent text-sm font-medium text-white transition-colors hover:bg-accent-deep disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        {playing ? '暂停环境音' : '播放环境音'}
      </button>

      <label className="block">
        <span className="text-xs font-medium text-ink/60">环境音音量</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
          aria-label="环境音音量"
          className="mt-2 w-full accent-accent"
        />
      </label>

      {!selectedId && <p className="text-xs text-ink/50">尚未选择环境音。所有素材为本地合成的演示音频。</p>}
    </div>
  )
}
