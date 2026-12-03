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
  `press min-h-[40px] rounded-full border px-4 py-2 text-xs transition-colors ${
    active
      ? 'border-accent bg-accent text-white hover:bg-accent-deep'
      : 'border-line text-ink/65 hover:border-accent hover:bg-sage hover:text-ink'
  } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`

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
        <p className="text-xs font-medium text-ink/60">视角</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={optionButton(perspective === 'first')} onClick={() => onPerspective('first')}>
            第一视角
          </button>
          <button type="button" className={optionButton(perspective === 'third')} onClick={() => onPerspective('third')}>
            第三视角
          </button>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-ink/60">场景画面</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={optionButton(mediaMode === 'image')} onClick={() => onMediaMode('image')}>
            静态图片
          </button>
          <button
            type="button"
            disabled={!motionAvailable}
            className={`${optionButton(mediaMode === 'video')} disabled:cursor-not-allowed disabled:opacity-35`}
            onClick={() => onMediaMode('video')}
          >
            动态画面
          </button>
        </div>
        {!motionAvailable && <p className="mt-2 text-xs text-ink/50">当前视角没有视频素材。</p>}
      </div>

      <VideoCacheControl
        src={videoSrc}
        perspectiveLabel={perspective === 'first' ? '第一视角' : '第三视角'}
      />

      <div>
        <p className="text-xs font-medium text-ink/60">场景声音</p>
        <div className="mt-2 flex gap-2">
          <button type="button" className={optionButton(!soundEnabled)} onClick={() => onSound(false)}>
            静音
          </button>
          <button type="button" className={optionButton(soundEnabled)} onClick={() => onSound(true)}>
            开启声音
          </button>
        </div>
      </div>

      <p className="border-t border-line pt-4 font-cn-serif text-xs leading-5 text-ink/55">
        视角、媒体模式与声音设置会写入 IndexedDB，刷新后自动恢复。番茄钟、音频与陪伴系统将在后续阶段开放。
      </p>
    </div>
  )
}
