import type { AudioTrack } from './assets'

/**
 * 环境音与音乐各自持有独立的 HTMLAudioElement，互不干扰。
 * 只负责播放控制，不决定何时自动播放；首次加载只装载资源，不主动发声。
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

  setAmbience(track: AudioTrack | null, volume: number): void {
    this.ambienceUrl = this.load(this.ambience, this.ambienceUrl, track)
    this.ambience.volume = Math.max(0, Math.min(1, volume))
  }

  setAmbienceVolume(volume: number): void {
    this.ambience.volume = Math.max(0, Math.min(1, volume))
  }

  async playAmbience(): Promise<boolean> {
    if (!this.ambienceUrl) return false
    try {
      await this.ambience.play()
      return true
    } catch {
      return false
    }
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

  async playMusic(): Promise<boolean> {
    if (!this.musicUrl) return false
    try {
      await this.music.play()
      return true
    } catch {
      return false
    }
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
