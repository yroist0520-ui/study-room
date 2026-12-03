import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import type { MediaMode, Perspective, StudyScene } from '@/types'
import { MediaFallback } from './MediaFallback'
import { SceneImage } from './SceneImage'
import { SceneVideo } from './SceneVideo'

interface RoomSceneViewerProps {
  scene: StudyScene
  perspective: Perspective
  mediaMode: MediaMode
  soundEnabled: boolean
}

/** 场景主体：只渲染当前视角素材，切换时轻微交叉淡入，避免白屏与闪烁。 */
export function RoomSceneViewer({ scene, perspective, mediaMode, soundEnabled }: RoomSceneViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState(true)
  const reduceMotion = useReducedMotion()

  const media = perspective === 'first' ? scene.firstPerson : scene.thirdPerson
  const hasMedia = Boolean(media.image || media.video)
  const useVideo = mediaMode === 'video' && Boolean(media.video) && inView

  // 提前准备两个视角的图片，减少切换时的闪烁。
  useEffect(() => {
    const urls = [scene.firstPerson.image, scene.thirdPerson.image].filter((url): url is string => Boolean(url))
    const images = urls.map((url) => {
      const image = new Image()
      image.src = url
      return image
    })
    return () => {
      // 不要把 src 置空：浏览器会把空字符串解析成当前页面地址，反而多发一次请求。
      // 解除事件引用后丢弃 Image 对象即可，浏览器会自行回收。
      images.forEach((image) => {
        image.onload = null
        image.onerror = null
      })
    }
  }, [scene.id])

  // 视频仅在场景进入视口时加载；离开视口立即暂停。
  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => setInView(entries[0]?.isIntersecting ?? true), {
      threshold: 0.01,
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const mediaKey = hasMedia ? `${perspective}-${useVideo ? 'video' : 'image'}-${media.video ?? media.image}` : `${perspective}-missing`

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden bg-[#111210]">
      <AnimatePresence initial={false}>
        <motion.div
          key={mediaKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.32, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          {!hasMedia ? (
            <MediaFallback
              label={scene.name}
              title="This perspective is not available"
              detail={`「${perspective === 'first' ? '第一视角' : '第三视角'}」素材尚未配置，未使用其他图片伪装切换。`}
            />
          ) : useVideo && media.video ? (
            <SceneVideo
              src={media.video}
              poster={media.poster ?? media.image ?? scene.coverImage}
              label={`${scene.name} · ${perspective === 'first' ? 'first person' : 'third person'}`}
              active={inView && !document.hidden}
              soundEnabled={soundEnabled}
            />
          ) : media.image ? (
            <SceneImage src={media.image} alt={`${scene.name} · ${perspective === 'first' ? 'first person' : 'third person'}`} />
          ) : (
            <MediaFallback label={scene.name} title="Media unavailable" />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
