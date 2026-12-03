import type { CameraPermissionState } from '@/types'

/**
 * 摄像头辅助的基础权限管理。
 *
 * 明确边界（第七阶段）：
 * - 不做 AI 人脸识别、姿态识别、视线追踪。
 * - 不录制、不截图、不上传、不保存任何原始画面。
 * - 只有用户在界面上主动点击开启才会调用 getUserMedia，页面加载时不会自动请求。
 * - 关闭功能时必须停止所有 MediaStreamTrack，避免摄像头指示灯常亮。
 */

let activeStream: MediaStream | null = null

/** 浏览器是否支持权限查询 API。Safari / iOS 上可能不支持，需要回退。 */
export function supportsPermissionQuery(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.permissions?.query === 'function'
}

/**
 * 查询浏览器真实的摄像头权限状态。
 * 不支持查询 API 时返回 'unknown'，由 getUserMedia 的实际结果决定最终状态。
 */
export async function queryCameraPermission(): Promise<CameraPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return 'unsupported'
  if (!supportsPermissionQuery()) return 'unknown'
  try {
    const status = await navigator.permissions.query({ name: 'camera' as PermissionName })
    if (status.state === 'granted') return 'granted'
    if (status.state === 'denied') return 'denied'
    return 'prompt'
  } catch {
    // 部分浏览器（iOS Safari）对 'camera' 权限名会抛错，回退为未知状态。
    return 'unknown'
  }
}

/**
 * 监听权限变化（用户从浏览器设置撤销授权时触发）。
 *
 * 返回的清理函数会真正移除 `change` 监听器 ——
 * 只设置 `cancelled` 标记并不能释放监听器，
 * 每次进出监督官页面都会多挂一个监听器，长期运行会累积泄漏。
 */
export function onCameraPermissionChange(handler: (state: CameraPermissionState) => void): () => void {
  if (!supportsPermissionQuery()) return () => {}

  let cancelled = false
  let detach: (() => void) | null = null

  void (async () => {
    try {
      const status = await navigator.permissions.query({ name: 'camera' as PermissionName })
      if (cancelled) return

      const listener = () => {
        const state = status.state
        handler(state === 'granted' ? 'granted' : state === 'denied' ? 'denied' : 'prompt')
      }
      status.addEventListener('change', listener)
      detach = () => status.removeEventListener('change', listener)
    } catch {
      // 不支持时静默跳过，界面仍显示「未知」状态。
    }
  })()

  return () => {
    cancelled = true
    detach?.()
    detach = null
  }
}

/** 停止当前持有的所有轨道并释放流。 */
export function stopCameraStream(): void {
  if (!activeStream) return
  activeStream.getTracks().forEach((track) => {
    try {
      track.stop()
    } catch {
      // 单个轨道停止失败不影响其余轨道释放。
    }
  })
  activeStream = null
}

/** 当前是否持有正在使用的摄像头流。 */
export function hasActiveCameraStream(): boolean {
  return activeStream !== null
}

export interface CameraStartResult {
  ok: boolean
  state: CameraPermissionState
  message: string
}

/**
 * 请求摄像头权限。成功即释放画面，仅保留「已授权」这一事实状态。
 * 成功后立即停止轨道：本阶段不做任何画面分析，长期占用摄像头没有意义。
 */
export async function requestCameraPermission(): Promise<CameraStartResult> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      state: 'unsupported',
      message: '当前浏览器不支持摄像头权限查询，无法启用摄像头辅助。',
    }
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
    activeStream = stream
    // 立刻释放轨道：只确认授权，不采集、不录制、不上传。
    stream.getTracks().forEach((track) => track.stop())
    activeStream = null
    return {
      ok: true,
      state: 'granted',
      message: '已获得摄像头授权。本版本不会上传或保存任何摄像头画面。',
    }
  } catch (error) {
    const name = error instanceof DOMException ? error.name : ''
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return {
        ok: false,
        state: 'denied',
        message: '摄像头授权被拒绝。可以在浏览器地址栏的权限设置中重新允许，监督官其他功能不受影响。',
      }
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return {
        ok: false,
        state: 'denied',
        message: '没有检测到可用的摄像头设备。',
      }
    }
    return {
      ok: false,
      state: 'unknown',
      message: '摄像头开启失败，请检查设备或浏览器设置后重试。',
    }
  }
}
