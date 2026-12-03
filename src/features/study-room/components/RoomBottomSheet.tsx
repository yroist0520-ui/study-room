import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

interface RoomBottomSheetProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** 移动端底部抽屉 / 桌面端浮动面板；点击外部或 Escape 关闭。 */
export function RoomBottomSheet({ title, onClose, children }: RoomBottomSheetProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <>
      <button
        type="button"
        aria-label="关闭面板"
        onClick={onClose}
        className="fixed inset-0 z-20 cursor-default bg-black/25"
      />
      <section
        role="dialog"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/20 bg-[#1b1c1a]/95 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-white md:inset-x-auto md:bottom-24 md:right-6 md:w-80 md:border md:pb-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-editorial text-2xl leading-none">{title}</h2>
          <button
            type="button"
            aria-label="关闭面板"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center border border-white/20 text-white/70 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 text-sm text-white/65">{children}</div>
      </section>
    </>
  )
}
