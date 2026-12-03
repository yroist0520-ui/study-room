import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getOrCreatePrivateRoom } from '@/db'
import { DEFAULT_SCENE_ID, getStudySceneById } from '@/features/scenes/data/studyScenes'
import { useUserStore } from '@/stores'
import { RoomErrorState, RoomLoadingState } from './components'
import { useImmersiveRoom } from './useImmersiveRoom'

/** 从场景详情进入：解析 sceneId、创建或复用私人房间，再跳转到持久化的 /room/:roomId。 */
export function PrivateRoomPage() {
  useImmersiveRoom()

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const scopeId = useUserStore((state) => state.scopeId)
  const scene = getStudySceneById(searchParams.get('sceneId') ?? DEFAULT_SCENE_ID)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!scopeId || !scene) return
    let cancelled = false
    setError(null)

    void getOrCreatePrivateRoom(scopeId, scene.id)
      .then((room) => {
        if (!cancelled) navigate(`/room/${room.id}`, { replace: true })
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : '房间创建失败')
      })

    return () => {
      cancelled = true
    }
  }, [scopeId, scene, navigate])

  if (!scene) {
    return <RoomErrorState title="Scene not found" message="sceneId 无法匹配任何场景，请返回场景列表重新选择。" />
  }
  if (error) return <RoomErrorState title="Could not create room" message={error} />

  return <RoomLoadingState label="Creating your private room…" />
}
