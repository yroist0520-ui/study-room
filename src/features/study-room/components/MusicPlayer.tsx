import { musicTracks } from '@/services/audio/assets'
import { useMusicStore } from '@/stores'

export function MusicPlayer() {
  const selectedId = useMusicStore((state) => state.selectedId)
  const playing = useMusicStore((state) => state.playing)
  const volume = useMusicStore((state) => state.volume)
  const select = useMusicStore((state) => state.select)
  const toggle = useMusicStore((state) => state.toggle)
  const next = useMusicStore((state) => state.next)
  const previous = useMusicStore((state) => state.previous)
  const setVolume = useMusicStore((state) => state.setVolume)

  const current = musicTracks.find((track) => track.id === selectedId)

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Now playing</p>
        <p className="mt-2 font-editorial text-2xl">{current?.name ?? 'No track selected'}</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/40">
          {playing ? 'Playing' : 'Paused'}
        </p>
        {/* 素材为本地合成音频，明确标注避免被误认为真实版权曲库。 */}
        <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-white/30">
          Locally generated demo audio
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={previous}
          className="min-h-[44px] flex-1 border border-white/25 text-[10px] uppercase tracking-[0.12em] text-white/70"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={!selectedId}
          className="min-h-[44px] flex-1 border border-white/50 text-[10px] uppercase tracking-[0.12em] text-white disabled:opacity-35"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          onClick={next}
          className="min-h-[44px] flex-1 border border-white/25 text-[10px] uppercase tracking-[0.12em] text-white/70"
        >
          Next
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {musicTracks.map((track) => (
          <button
            key={track.id}
            type="button"
            onClick={() => select(track.id)}
            aria-pressed={selectedId === track.id}
            className={`min-h-[40px] border px-3 text-[10px] uppercase tracking-[0.1em] ${
              selectedId === track.id ? 'border-white/70 bg-white/15 text-white' : 'border-white/20 text-white/55'
            }`}
          >
            {track.name}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">Music volume</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
          aria-label="音乐音量"
          className="mt-2 w-full accent-white"
        />
      </label>
    </div>
  )
}
