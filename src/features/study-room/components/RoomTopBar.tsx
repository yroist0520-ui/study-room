import { ArrowLeft, Settings2, Volume2, VolumeX, X } from 'lucide-react'

interface RoomTopBarProps {
  sceneName: string
  sceneMeta: string
  soundEnabled: boolean
  onToggleSound: () => void
  onSettings: () => void
  onExit: () => void
}

/** 轻量顶部控制区：不占据场景主体。 */
export function RoomTopBar({ sceneName, sceneMeta, soundEnabled, onToggleSound, onSettings, onExit }: RoomTopBarProps) {
  const iconButton =
    'flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card/90 text-ink/70 shadow-soft backdrop-blur-sm transition-colors hover:bg-card hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent'

  return (
    <div className="safe-top absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 sm:p-6">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" aria-label="返回场景列表" onClick={onExit} className={iconButton}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="truncate font-cn-serif text-xl leading-snug text-white drop-shadow sm:text-2xl">{sceneName}</p>
          <p className="mt-1 truncate text-[11px] text-white/70 drop-shadow">{sceneMeta}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          aria-label={soundEnabled ? '关闭场景声音' : '开启场景声音'}
          onClick={onToggleSound}
          className={iconButton}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <button type="button" aria-label="自习室设置" onClick={onSettings} className={iconButton}>
          <Settings2 className="h-4 w-4" />
        </button>
        <button type="button" aria-label="退出自习室" onClick={onExit} className={iconButton}>
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
