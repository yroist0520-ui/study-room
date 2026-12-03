import { ambienceTracks } from '@/services/audio/assets'
import { useAmbienceStore } from '@/stores'

export function AmbienceSelector() {
  const selectedId = useAmbienceStore((state) => state.selectedId)
  const playing = useAmbienceStore((state) => state.playing)
  const volume = useAmbienceStore((state) => state.volume)
  const select = useAmbienceStore((state) => state.select)
  const toggle = useAmbienceStore((state) => state.toggle)
  const setVolume = useAmbienceStore((state) => state.setVolume)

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
              className={`min-h-[44px] border px-2 text-[10px] uppercase tracking-[0.1em] transition-colors ${
                active ? 'border-white/70 bg-white/15 text-white' : 'border-white/20 text-white/55 hover:text-white'
              } focus-visible:outline focus-visible:outline-2 focus-visible:outline-white`}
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
        className="min-h-[44px] w-full border border-white/40 text-[10px] uppercase tracking-[0.16em] text-white disabled:opacity-35"
      >
        {playing ? 'Pause ambience' : 'Play ambience'}
      </button>

      <label className="block">
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">Ambience volume</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
          aria-label="环境音音量"
          className="mt-2 w-full accent-white"
        />
      </label>

      {!selectedId && <p className="text-xs text-white/45">尚未选择环境音。所有素材为本地合成演示音频。</p>}
    </div>
  )
}
