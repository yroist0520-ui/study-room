import type { MediaMode, Perspective } from '@/types'
import { VideoCacheControl } from './VideoCacheControl'

interface RoomSettingsPanelProps {
  perspective: Perspective
  mediaMode: MediaMode
  motionAvailable: boolean
  soundEnabled: boolean
  /** 当前视角的视频地址，用于离线缓存入口。 */
  videoSrc: string | null
  onPerspective: (value: Perspective) => void
  onMediaMode: (value: MediaMode) => void
  onSound: (value: boolean) => void
}

const optionButton = (active: boolean) =>
  `min-h-[40px] border px-3 py-2 text-[10px] uppercase tracking-[0.14em] transition-colors ${
    active ? 'border-white/70 bg-white/15 text-white' : 'border-white/20 text-white/55 hover:text-white'
  } focus-visible:outline focus-visible:outline-2 focus-visible:outline-white`

export function RoomSettingsPanel({
  perspective,
  mediaMode,
  motionAvailable,
  soundEnabled,
  videoSrc,
  onPerspective,
  onMediaMode,
  onSound,
}: RoomSettingsPanelProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Perspective</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={optionButton(perspective === 'first')} onClick={() => onPerspective('first')}>
            First person
          </button>
          <button type="button" className={optionButton(perspective === 'third')} onClick={() => onPerspective('third')}>
            Third person
          </button>
        </div>
      </div>

      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Scene media</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={optionButton(mediaMode === 'image')} onClick={() => onMediaMode('image')}>
            Still image
          </button>
          <button
            type="button"
            disabled={!motionAvailable}
            className={`${optionButton(mediaMode === 'video')} disabled:cursor-not-allowed disabled:opacity-35`}
            onClick={() => onMediaMode('video')}
          >
            Motion scene
          </button>
        </div>
        {!motionAvailable && <p className="mt-2 text-xs text-white/40">当前视角没有视频素材。</p>}
      </div>

      <VideoCacheControl
        src={videoSrc}
        perspectiveLabel={perspective === 'first' ? '第一视角' : '第三视角'}
      />

      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Scene sound</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={optionButton(!soundEnabled)} onClick={() => onSound(false)}>
            Muted
          </button>
          <button type="button" className={optionButton(soundEnabled)} onClick={() => onSound(true)}>
            Sound on
          </button>
        </div>
      </div>

      <p className="border-t border-white/10 pt-4 font-cn-serif text-xs leading-5 text-white/40">
        视角、媒体模式与声音设置会写入 IndexedDB，刷新后自动恢复。番茄钟、音频与陪伴系统将在后续阶段开放。
      </p>
    </div>
  )
}
