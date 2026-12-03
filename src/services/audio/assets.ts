import { withBase } from '@/config/basePath'
/** 音频资源清单：全部为程序合成的演示素材，本地保存，无第三方版权依赖。 */
export interface AudioTrack {
  id: string
  name: string
  url: string
  status: 'ready' | 'pending'
  source: 'generated-demo'
}

export const ambienceTracks: AudioTrack[] = [
  { id: 'rain', name: '雨声', url: withBase('/ambience/rain.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'forest', name: '林间', url: withBase('/ambience/forest.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'ocean', name: '海边', url: withBase('/ambience/ocean.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'cafe', name: '咖啡馆', url: withBase('/ambience/cafe.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'fireplace', name: '炉火', url: withBase('/ambience/fireplace.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'white-noise', name: '白噪音', url: withBase('/ambience/white-noise.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'library', name: '图书馆', url: withBase('/ambience/library.wav'), status: 'ready', source: 'generated-demo' },
]

export const musicTracks: AudioTrack[] = [
  { id: 'quiet-room', name: '安静的房间', url: withBase('/music/quiet-room.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'slow-evening', name: '缓慢的傍晚', url: withBase('/music/slow-evening.wav'), status: 'ready', source: 'generated-demo' },
  { id: 'night-pages', name: '夜晚翻页', url: withBase('/music/night-pages.wav'), status: 'ready', source: 'generated-demo' },
]

export const chimeUrl = withBase('/icons/chime.wav')

export function findTrack(tracks: AudioTrack[], id: string | null): AudioTrack | null {
  if (!id) return null
  return tracks.find((track) => track.id === id) ?? null
}
