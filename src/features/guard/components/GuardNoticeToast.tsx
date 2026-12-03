import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useGuardStore } from '@/stores'

/** 轻提示的自动消失时间；不打断学习节奏。 */
const NOTICE_TIMEOUT = 9_000

/**
 * 监督提醒的轻提示条。
 * 温和措辞、不做分心判定、不打断计时器；用户可手动关闭。
 */
export function GuardNoticeToast({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const notice = useGuardStore((state) => state.notice)
  const dismissNotice = useGuardStore((state) => state.dismissNotice)
  // 遵循系统「减少动态效果」偏好：此时只淡入淡出，不做位移。
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(dismissNotice, NOTICE_TIMEOUT)
    return () => window.clearTimeout(timer)
  }, [notice, dismissNotice])

  const dark = tone === 'dark'
  const offset = reduceMotion ? 0 : -8

  return (
    <AnimatePresence>
      {notice && (
        <motion.div
          key={notice.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: offset }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: offset }}
          transition={{ duration: reduceMotion ? 0.01 : 0.2 }}
          className={`pointer-events-auto flex w-[min(22rem,calc(100vw-2rem))] items-start gap-3 rounded-2xl border p-4 ${
            dark ? 'border-white/20 bg-black/70 text-white' : 'border-line bg-card text-ink shadow-soft'
          }`}
        >
          <div className="min-w-0 flex-1">
            <p className="font-cn-serif text-lg leading-none">{notice.title}</p>
            <p className={`mt-1.5 text-xs leading-5 ${dark ? 'text-white/65' : 'text-muted'}`}>{notice.body}</p>
          </div>
          <button
            type="button"
            aria-label="关闭提醒"
            onClick={dismissNotice}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors press ${
              dark ? 'border-white/25 text-white/70 hover:bg-white/10' : 'border-line text-muted hover:bg-sage hover:text-accent-deep'
            } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
