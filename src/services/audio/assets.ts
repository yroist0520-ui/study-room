/** 音频资源清单：全部为程序合成的演示素材，本地保存，无第三方版权依赖。 */
export interface AudioTrack {
  id: string
  name: string
  url: string
  status: 'ready' | 'pending'
  source: 'generated-demo'
}

export const ambienceTracks: AudioTrack[] = [
  { id: 'rain', name: 'Rain', url: '/ambience/rain.wav', status: 'ready', source: 'generated-demo' },
  { id: 'forest', name: 'Forest', url: '/ambience/forest.wav', status: 'ready', source: 'generated-demo' },
  { id: 'ocean', name: 'Ocean', url: '/ambience/ocean.wav', status: 'ready', source: 'generated-demo' },
  { id: 'cafe', name: 'Cafe', url: '/ambience/cafe.wav', status: 'ready', source: 'generated-demo' },
  { id: 'fireplace', name: 'Fireplace', url: '/ambience/fireplace.wav', status: 'ready', source: 'generated-demo' },
  { id: 'white-noise', name: 'White Noise', url: '/ambience/white-noise.wav', status: 'ready', source: 'generated-demo' },
  { id: 'library', name: 'Library', url: '/ambience/library.wav', status: 'ready', source: 'generated-demo' },
]

export const musicTracks: AudioTrack[] = [
  { id: 'quiet-room', name: 'Quiet Room', url: '/music/quiet-room.wav', status: 'ready', source: 'generated-demo' },
  { id: 'slow-evening', name: 'Slow Evening', url: '/music/slow-evening.wav', status: 'ready', source: 'generated-demo' },
  { id: 'night-pages', name: 'Night Pages', url: '/music/night-pages.wav', status: 'ready', source: 'generated-demo' },
]

export const chimeUrl = '/icons/chime.wav'

export function findTrack(tracks: AudioTrack[], id: string | null): AudioTrack | null {
  if (!id) return null
  return tracks.find((track) => track.id === id) ?? null
}
