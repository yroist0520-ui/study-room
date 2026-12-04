import type { AudioTrack } from './assets'

/**
 * 环境音与音乐各自持有独立的 HTMLAudioElement，互不干扰。
 *
 * 播放健壮性（修复「音效和背景音乐不能加载 / 没声音」）：
 * - play() 前先等资源进入可播放状态（canplay），避免在还没 load 完时调用被浏览器拒绝；
 * - 若资源在超时内仍不可播，返回 false 而不是静默失败；
 * - iOS Safari 在用户手势内才允许出声，因此所有 play 都由用户点击触发。
 */
class AudioManager {
  private ambience = new Audio()
  private music = new Audio()
  private ambienceUrl: string | null = null
  private musicUrl: string | null = null

  constructor() {
    this.ambience.loop = true
    this.music.loop = true
    this.ambience.preload = 'auto'
    this.music.preload = 'auto'
    if (typeof document !== 'undefined' && document.body) {
      this.ambience.hidden = true
      this.music.hidden = true
      this.ambience.dataset.audio = 'ambience'
      this.music.dataset.audio = 'music'
      document.body.append(this.ambience, this.music)
    }
    this.bindPageLifecycle()
  }

  /**
   * 页面被真正卸载时释放音频资源。
   *
   * 只监听 pagehide —— 不额外注册 visibilitychange，
   * 以免与监督官、计时运行时已有的监听器叠加
   * （项目约定：同一类全局事件在任一时刻只应有一处注册）。
   */
  private bindPageLifecycle(): void {
    if (typeof window === 'undefined') return
    window.addEventListener('pagehide', () => this.dispose(), { once: true })
  }

  private load(audio: HTMLAudioElement, current: string | null, track: AudioTrack | null): string | null {
    if (!track || track.status !== 'ready') {
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      return null
    }
    if (current !== track.url) {
      audio.pause()
      audio.src = track.url
      audio.load()
      return track.url
    }
    return current
  }

  /**
   * 等待音频具备可播放数据。
   * readyState >= 3（HAVE_FUTURE_DATA）即可调用 play()；
   * 出错或超时返回 false，交由调用方决定是否提示用户。
   */
  private waitForCanPlay(audio: HTMLAudioElement, timeoutMs = 8000): Promise<boolean> {
    if (audio.readyState >= 3) return Promise.resolve(true)
    return new Promise((resolve) => {
      let settled = false
      const cleanup = () => {
        audio.removeEventListener('canplay', onReady)
        audio.removeEventListener('canplaythrough', onReady)
        audio.removeEventListener('error', onError)
        window.clearTimeout(timer)
      }
      const onReady = () => {
        if (settled) return
        settled = true
        cleanup()
        resolve(true)
      }
      const onError = () => {
        if (settled) return
        settled = true
        cleanup()
        resolve(false)
      }
      const timer = window.setTimeout(() => {
        if (settled) return
        settled = true
        cleanup()
        // 超时后若已有部分数据仍尝试播放，否则视为失败。
        resolve(audio.readyState >= 2)
      }, timeoutMs)
      audio.addEventListener('canplay', onReady)
      audio.addEventListener('canplaythrough', onReady)
      audio.addEventListener('error', onError)
    })
  }

  private async play(audio: HTMLAudioElement, url: string | null): Promise<boolean> {
    if (!url) return false
    const ready = await this.waitForCanPlay(audio)
    if (!ready) return false
    try {
      await audio.play()
      return true
    } catch {
      return false
    }
  }

  setAmbience(track: AudioTrack | null, volume: number): void {
    this.ambienceUrl = this.load(this.ambience, this.ambienceUrl, track)
    this.ambience.volume = Math.max(0, Math.min(1, volume))
  }

  setAmbienceVolume(volume: number): void {
    this.ambience.volume = Math.max(0, Math.min(1, volume))
  }

  playAmbience(): Promise<boolean> {
    return this.play(this.ambience, this.ambienceUrl)
  }

  pauseAmbience(): void {
    this.ambience.pause()
  }

  setMusic(track: AudioTrack | null, volume: number): void {
    this.musicUrl = this.load(this.music, this.musicUrl, track)
    this.music.volume = Math.max(0, Math.min(1, volume))
  }

  setMusicVolume(volume: number): void {
    this.music.volume = Math.max(0, Math.min(1, volume))
  }

  playMusic(): Promise<boolean> {
    return this.play(this.music, this.musicUrl)
  }

  pauseMusic(): void {
    this.music.pause()
  }

  /** 页面离开应用时释放音频资源。 */
  dispose(): void {
    this.pauseAmbience()
    this.pauseMusic()
    this.ambience.removeAttribute('src')
    this.music.removeAttribute('src')
    this.ambience.load()
    this.music.load()
    this.ambienceUrl = null
    this.musicUrl = null
  }
}

export const audioManager = new AudioManager()
