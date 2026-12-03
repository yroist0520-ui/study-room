import { useEffect, useRef, useState } from 'react'
import { SceneImage } from './SceneImage'

interface SceneVideoProps {
  src: string
  poster: string
  label: string
  active: boolean
  soundEnabled: boolean
}

/**
 * 动态场景播放器：
 * - 默认静音循环，尊重 iOS 自动播放限制；
 * - 页面不可见或离开视口时暂停；
 * - 播放失败回退到静态封面；
 * - 卸载时释放媒体资源。
 *
 * 视频缓存入口放在「房间设置 → 离线视频」中：
 * 这里的按钮会与顶部栏、底部控制栏的悬浮控件互相遮挡，
 * 放进设置面板既不会挡住场景，也不会误触。
 */
export function SceneVideo({ src, poster, label, active, soundEnabled }: SceneVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [failed, setFailed] = useState(false)
  const [blocked, setBlocked] = useState(false)

  useEffect(() => {
    if (!active || failed) return
    const video = videoRef.current
    if (!video) return

    video.muted = !soundEnabled
    const tryPlay = () => {
      void video.play().then(() => setBlocked(false)).catch(() => setBlocked(true))
    }

    if (video.readyState >= 2) tryPlay()
    else video.addEventListener('canplay', tryPlay, { once: true })

    const onVisibilityChange = () => {
      if (document.hidden) video.pause()
      else tryPlay()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      video.removeEventListener('canplay', tryPlay)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      video.pause()
    }
  }, [active, soundEnabled, failed])

  // 卸载时彻底释放媒体资源，避免解码器与网络连接残留。
  useEffect(() => {
    return () => {
      const video = videoRef.current
      if (!video) return
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [])

  if (failed) return <SceneImage src={poster} alt={label} />

  return (
    <div className="relative h-full w-full bg-[#111210]">
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted={!soundEnabled}
        loop
        playsInline
        preload="metadata"
        aria-label={label}
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
      {blocked && (
        <button
          type="button"
          onClick={() => {
            const video = videoRef.current
            if (!video) return
            video.muted = !soundEnabled
            void video.play().then(() => setBlocked(false)).catch(() => setBlocked(true))
          }}
          className="press absolute bottom-28 left-1/2 -translate-x-1/2 rounded-full border border-white/40 bg-black/45 px-5 py-2.5 text-sm text-white backdrop-blur-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          播放场景
        </button>
      )}
    </div>
  )
}
