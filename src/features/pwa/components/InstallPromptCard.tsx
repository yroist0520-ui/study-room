import { useState } from 'react'
import { Share, PlusSquare, X } from 'lucide-react'
import { hasDeferredInstallPrompt, triggerInstall } from '@/hooks/usePwaRuntime'
import { usePwaStore } from '@/stores/pwaStore'

interface InstallPromptCardProps {
  className?: string
}

/**
 * 安装引导卡片。
 *
 * 平台差异（这是 iOS 支持的关键，不能假设所有设备都有 beforeinstallprompt）：
 * - Chromium 系（Chrome / Edge / 安卓）：监听 beforeinstallprompt，
 *   由用户点击后调用 prompt() 触发原生安装框。
 * - iOS Safari：**不支持** beforeinstallprompt，只能引导用户
 *   使用「分享 → 添加到主屏幕」。本组件提供可点击的分享图标与文字步骤，
 *   不做任何无法关闭的强制弹窗。
 * - 已安装（standalone）：整个卡片隐藏。
 */
export function InstallPromptCard({ className = '' }: InstallPromptCardProps) {
  const install = usePwaStore((state) => state.install)
  const [dismissed, setDismissed] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [nativeAvailable, setNativeAvailable] = useState(() => hasDeferredInstallPrompt())

  // 已安装或用户主动关闭后不再出现。
  if (install.isStandalone || install.hasInstalled || dismissed) return null

  const handleNativeInstall = async () => {
    setInstalling(true)
    const accepted = await triggerInstall()
    setInstalling(false)
    if (accepted) {
      usePwaStore.getState().setInstallState({ hasInstalled: true, isStandalone: true })
    } else {
      // 用户取消后浏览器会再次触发 beforeinstallprompt，下次仍可安装。
      setNativeAvailable(hasDeferredInstallPrompt())
    }
  }

  const showNative = install.capability === 'native-prompt'
  const showIosGuide = install.capability === 'ios-manual'

  if (!showNative && !showIosGuide) return null

  return (
    <section
      className={`rounded-2xl border border-line bg-card p-5 shadow-soft ${className}`}
      aria-labelledby="install-prompt-title"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="install-prompt-title" className="font-cn-serif text-xl font-semibold leading-tight text-ink">
            安装到主屏幕
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            安装后可全屏运行、离线打开本地数据，启动更快。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="关闭安装提示"
          className="-mr-1 -mt-1 shrink-0 p-2 text-muted transition-colors hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {showNative && (
        <div className="mt-4">
          <button
            type="button"
            onClick={handleNativeInstall}
            disabled={installing || !nativeAvailable}
            className="press inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlusSquare className="h-4 w-4" aria-hidden="true" />
            {installing ? '正在安装…' : '安装应用'}
          </button>
          {!nativeAvailable && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              浏览器已就绪，若点击无反应，可从地址栏右侧的安装图标手动安装。
            </p>
          )}
        </div>
      )}

      {showIosGuide && (
        <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-ink/80">
          <li className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage text-accent-deep">
              <Share className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            在 Safari 底部点击
            <strong className="font-semibold">分享</strong>
            按钮
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage text-[11px] font-semibold text-accent-deep">
              +
            </span>
            在菜单中选择
            <strong className="font-semibold">添加到主屏幕</strong>
          </li>
          <li className="flex items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage text-[11px] font-semibold text-accent-deep">
              3
            </span>
            确认名称后点
            <strong className="font-semibold">添加</strong>
          </li>
        </ol>
      )}
    </section>
  )
}
