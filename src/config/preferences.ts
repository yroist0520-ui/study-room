/**
 * 用户偏好的默认值常量。
 *
 * 放在独立模块里，避免 `db/preferences` 与 `features/sync` 互相引用形成循环依赖：
 * preferences 会调用 syncTracker，而 syncTracker 又依赖 mappers。
 */
export const DEFAULT_DAILY_GOAL_MINUTES = 120
export const DEFAULT_SOUND_VOLUME = 0.6
export const DEFAULT_AMBIENCE_VOLUME = 0.5
export const DEFAULT_MUSIC_VOLUME = 0.45
