import { useEffect } from 'react'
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

  // 首次打开面板时默认选中第一首，避免「播放」按钮因未选择而一直处于禁用态。
  useEffect(() => {
    if (!selectedId && musicTracks.length > 0) {
      select(musicTracks[0]!.id)
    }
  }, [selectedId, select])

  const current = musicTracks.find((track) => track.id === selectedId)

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-medium text-ink/60">正在播放</p>
        <p className="mt-2 font-editorial text-2xl leading-snug">{current?.name ?? '未选择曲目'}</p>
        <p className="mt-1 text-xs text-ink/55">{playing ? '播放中' : '已暂停'}</p>
        {/* 素材为本地合成音频，明确标注避免被误认为真实版权曲库。 */}
        <p className="mt-2 text-xs text-ink/45">本地合成的演示音频</p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={previous}
          className="press min-h-[44px] flex-1 rounded-full border border-line text-sm text-ink/70 transition-colors hover:border-accent hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          上一首
        </button>
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={!selectedId}
          className="press min-h-[44px] flex-1 rounded-full bg-accent text-sm font-medium text-white transition-colors hover:bg-accent-deep disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {playing ? '暂停' : '播放'}
        </button>
        <button
          type="button"
          onClick={next}
          className="press min-h-[44px] flex-1 rounded-full border border-line text-sm text-ink/70 transition-colors hover:border-accent hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          下一首
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {musicTracks.map((track) => (
          <button
            key={track.id}
            type="button"
            onClick={() => select(track.id)}
            aria-pressed={selectedId === track.id}
            className={`press min-h-[40px] rounded-full border px-3 text-xs transition-colors ${
              selectedId === track.id
                ? 'border-accent bg-accent text-white'
                : 'border-line text-ink/65 hover:border-accent hover:bg-sage hover:text-ink'
            } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
          >
            {track.name}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="text-xs font-medium text-ink/60">音乐音量</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
          aria-label="音乐音量"
          className="mt-2 w-full accent-accent"
        />
      </label>
    </div>
  )
}
