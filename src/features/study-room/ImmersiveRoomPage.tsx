import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CompanionLayer } from '@/features/companions/components'
import { getStudySceneById } from '@/features/scenes/data/studyScenes'
import { useGuardMonitor } from '@/hooks'
import { useCompanionStore, useRoomStore, type RoomPanelId } from '@/stores'
import type { MediaMode, Perspective } from '@/types'
import {
  PerspectiveSwitcher,
  RoomBottomSheet,
  RoomControlBar,
  RoomErrorState,
  RoomLoadingState,
  RoomSceneViewer,
  RoomSettingsPanel,
  RoomTopBar,
  ToolPanelContent,
  TimerCompletionDialog,
} from './components'
import { useRoomConfig } from './hooks/useRoomConfig'
import { useImmersiveRoom } from './useImmersiveRoom'

const panelTitles: Record<Exclude<RoomPanelId, null>, string> = {
  settings: 'Room settings',
  timer: 'Focus timer',
  tasks: 'Study tasks',
  ambience: 'Ambience',
  music: 'Music',
  companions: 'Companions',
  guard: 'Focus guard',
}

/** 沉浸式自习室主体：场景占满视口，UI 只做轻量悬浮辅助。 */
export function ImmersiveRoomPage() {
  const { roomId } = useParams<{ roomId: string }>()
  useImmersiveRoom()
  // 监督官只在自习室页面进行检测，离开页面即停止监听。
  useGuardMonitor(true)
  const navigate = useNavigate()
  const { update } = useRoomConfig(roomId)

  const loadState = useRoomStore((state) => state.loadState)
  const currentSceneId = useRoomStore((state) => state.currentSceneId)
  const perspective = useRoomStore((state) => state.perspective)
  const mediaMode = useRoomStore((state) => state.mediaMode)
  const soundEnabled = useRoomStore((state) => state.soundEnabled)
  const activePanel = useRoomStore((state) => state.activePanel)
  const setActivePanel = useRoomStore((state) => state.setActivePanel)
  const companionEditing = useRoomStore((state) => state.companionEditing)
  const reloadCompanions = useCompanionStore((state) => state.reload)

  const scene = getStudySceneById(currentSceneId)

  useEffect(() => {
    if (roomId) void reloadCompanions()
  }, [roomId, reloadCompanions])

  if (loadState === 'loading') return <RoomLoadingState />
  if (loadState === 'error' || !scene) {
    return (
      <RoomErrorState
        message="房间不存在、已删除，或不属于当前游客。请返回场景列表重新进入。"
      />
    )
  }

  const firstAvailable = Boolean(scene.firstPerson.image || scene.firstPerson.video)
  const thirdAvailable = Boolean(scene.thirdPerson.image || scene.thirdPerson.video)
  const currentMedia = perspective === 'first' ? scene.firstPerson : scene.thirdPerson
  const motionAvailable = Boolean(currentMedia.video)

  const handlePerspective = (value: Perspective) => {
    void update({ perspective: value })
  }

  const handleMediaMode = (value: MediaMode) => {
    if (value === 'video' && !motionAvailable) return
    void update({ mediaMode: value })
  }

  const handleSound = (value: boolean) => {
    void update({ soundEnabled: value })
  }

  const closePanel = () => setActivePanel(null)
  const exitRoom = () => navigate('/explore')

  return (
    <div className="relative h-dvh min-h-dvh w-full overflow-hidden bg-[#111210]">
      <RoomSceneViewer
        scene={scene}
        perspective={perspective}
        mediaMode={mediaMode}
        soundEnabled={soundEnabled}
      />

      <RoomTopBar
        sceneName={scene.name}
        sceneMeta={scene.sceneLabel ?? scene.category}
        soundEnabled={soundEnabled}
        onToggleSound={() => handleSound(!soundEnabled)}
        onSettings={() => setActivePanel('settings')}
        onExit={exitRoom}
      />

      <div className="absolute left-1/2 top-20 z-10 -translate-x-1/2 sm:top-24">
        <PerspectiveSwitcher
          perspective={perspective}
          available={{ first: firstAvailable, third: thirdAvailable }}
          onChange={handlePerspective}
        />
      </div>

      {mediaMode === 'video' && !motionAvailable && (
        <p className="absolute left-1/2 top-[7.6rem] z-10 max-w-[80vw] -translate-x-1/2 text-center text-[10px] uppercase tracking-[0.14em] text-white/45 sm:top-[8.6rem]">
          Motion scene is only available in first person for this space
        </p>
      )}

      <CompanionLayer perspective={perspective} editable={companionEditing} />

      <RoomControlBar activePanel={activePanel} onSelect={setActivePanel} />

      <TimerCompletionDialog />

      {activePanel && (
        <RoomBottomSheet title={panelTitles[activePanel]} onClose={closePanel}>
          {activePanel === 'settings' ? (
            <RoomSettingsPanel
              perspective={perspective}
              mediaMode={mediaMode}
              motionAvailable={motionAvailable}
              soundEnabled={soundEnabled}
              videoSrc={currentMedia.video ?? null}
              onPerspective={handlePerspective}
              onMediaMode={handleMediaMode}
              onSound={handleSound}
            />
          ) : (
            <ToolPanelContent panel={activePanel} />
          )}
        </RoomBottomSheet>
      )}
    </div>
  )
}
