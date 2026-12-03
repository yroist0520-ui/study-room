import { chimeUrl } from './assets'

/**
 * 轻量完成提示音。浏览器可能在用户未交互时拒绝播放，失败时返回 false，
 * 由 UI 显示视觉提醒，不强制发声。
 */
export function playCompletionChime(): boolean {
  try {
    const audio = new Audio(chimeUrl)
    audio.volume = 0.5
    void audio.play().catch(() => undefined)
    return true
  } catch {
    return false
  }
}
