/**
 * 监督官（Study Guard）相关类型。
 *
 * 设计约束：
 * - cameraPreference 只是用户意愿，真实授权状态必须来自浏览器权限 API（CameraPermissionState）。
 * - GuardEvent 只记录事件类型与时间，不记录任何键盘输入内容、浏览的网址或摄像头画面。
 */

/** 监督强度。QUIET 为默认等级。 */
export type GuardLevel = 'quiet' | 'normal' | 'strict'

/** 可独立开关的提醒类型。 */
export type GuardAlertKey = 'visibility' | 'idle' | 'focusComplete' | 'breakComplete'

/** 监督官设置，按游客（guestId）隔离，主键即 guestId。 */
export interface GuardSettings {
  id: string
  /** 游客 UUID；需求文档中的 userId 对应本项目的 guestId 概念 */
  guestId: string
  enabled: boolean
  level: GuardLevel
  /** 页面离开 / 窗口失焦提醒 */
  visibilityAlert: boolean
  /** 长时间无交互提醒 */
  idleAlert: boolean
  /** 专注完成提醒 */
  focusCompleteAlert: boolean
  /** 休息结束提醒 */
  breakCompleteAlert: boolean
  /** 无交互提醒间隔，单位分钟 */
  reminderInterval: number
  /** 用户是否希望启用摄像头辅助（仅为偏好，不代表已授权） */
  cameraPreference: boolean
  updatedAt: number
}

/** 监督事件类型。 */
export type GuardEventType =
  | 'PAGE_HIDDEN'
  | 'PAGE_VISIBLE'
  | 'WINDOW_BLUR'
  | 'WINDOW_FOCUS'
  | 'IDLE_REMINDER'
  | 'FOCUS_REMINDER'
  | 'BREAK_REMINDER'

/** 监督事件记录。duration 单位秒，表示该状态的持续时长。 */
export interface GuardEvent {
  id: string
  guestId: string
  roomId: string | null
  eventType: GuardEventType
  occurredAt: number
  duration: number | null
  createdAt: number
}

/** 浏览器摄像头权限的真实状态。 */
export type CameraPermissionState = 'granted' | 'denied' | 'prompt' | 'unknown' | 'unsupported'

/** 监督提醒通知，用于页面与自习室内的轻提示。 */
export interface GuardNotice {
  id: string
  kind: 'away' | 'back' | 'idle' | 'focus' | 'break' | 'interrupted' | 'info'
  title: string
  body: string
  at: number
}

/** 各强度等级的默认无交互提醒间隔（分钟）。 */
export const GUARD_LEVEL_DEFAULTS: Record<GuardLevel, { idleIntervalMinutes: number; label: string }> = {
  quiet: { idleIntervalMinutes: 20, label: '温柔' },
  normal: { idleIntervalMinutes: 10, label: '普通' },
  strict: { idleIntervalMinutes: 5, label: '严格' },
}

/** 无交互提醒间隔的可选值（分钟）。 */
export const GUARD_IDLE_INTERVAL_OPTIONS = [5, 10, 15, 20, 30] as const

/** 暂停监督的可选时长（分钟）。 */
export const GUARD_PAUSE_OPTIONS = [15, 30] as const
