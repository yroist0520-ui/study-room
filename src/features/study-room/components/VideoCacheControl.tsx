import { useEffect, useState } from 'react'
import { Check, Download, Loader2, Trash2 } from 'lucide-react'
import {
  cacheVideo,
  clearVideoCache,
  getVideoCacheState,
  isVideoCached,
} from '@/features/sync/services/videoCache'

interface VideoCacheControlProps {
  /** 当前视角的视频地址；没有视频时整个控件不渲染。 */
  src: string | null
  /** 视角名称，用于文案。 */
  perspectiveLabel: string
}

/**
 * 场景视频的手动缓存控件。
 *
 * - **默认不缓存视频**：大型视频体积大，只有用户明确点击才下载。
 * - **入口放在设置面板里**：避免与顶部栏/底部控制栏的悬浮按钮互相遮挡，
 *   也让用户在切到动态场景之前就能先预缓存。
 * - **容量受控**：最多 3 条，超出由缓存服务淘汰最旧的一条。
 */
export function VideoCacheControl({ src, perspectiveLabel }: VideoCacheControlProps) {
  const [cached, setCached] = useState(false)
  const [caching, setCaching] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!src) {
      setCached(false)
      setCount(0)
      return
    }
    let cancelled = false
    void Promise.all([isVideoCached(src), getVideoCacheState(src)]).then(([isCached, state]) => {
      if (cancelled) return
      setCached(isCached)
      setCount(state.count)
    })
    return () => {
      cancelled = true
    }
  }, [src])

  if (!src) return null

  const handleCache = async () => {
    setCaching(true)
    setMessage(null)
    const result = await cacheVideo(src)
    setCaching(false)
    if (result.status === 'cached') {
      setCached(true)
      setMessage('已缓存，可离线观看')
    } else if (result.status === 'already-cached') {
      setCached(true)
      setMessage('已经缓存过了')
    } else if (result.status === 'too-large') {
      setMessage('视频过大，已跳过缓存')
    } else if (result.status === 'failed') {
      setMessage(`缓存失败：${result.message}`)
    } else {
      setMessage('当前环境不支持离线缓存')
    }
    const state = await getVideoCacheState(src)
    setCount(state.count)
  }

  const handleClear = async () => {
    await clearVideoCache()
    setCached(false)
    setMessage('已清除视频缓存，学习记录不受影响')
    const state = await getVideoCacheState(src)
    setCount(state.count)
  }

  const primaryButton =
    'press inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-40'
  const secondaryButton =
    'press inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs text-ink/55 transition-colors hover:border-accent hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-30'

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-ink/60">离线视频</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handleCache()}
          disabled={caching || cached}
          className={primaryButton}
        >
          {caching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : cached ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {caching ? '缓存中' : cached ? '已缓存' : '缓存场景'}
        </button>
        <button
          type="button"
          onClick={() => void handleClear()}
          disabled={count === 0}
          className={secondaryButton}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          清除视频缓存
        </button>
      </div>
      <p className="text-xs leading-5 text-ink/55">
        视频不会自动下载。点击「缓存场景」后该{perspectiveLabel}视频会保存到本机，离线时也能播放；最多保留 3 个，超出会自动移除最早的一个。
      </p>
      {message && <p className="text-xs leading-5 text-ink/75">{message}</p>}
    </div>
  )
}
