import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { getRecentGuardEvents } from '@/db/guard'
import { useGuardStore, useUserStore } from '@/stores'
import {
  GUARD_IDLE_INTERVAL_OPTIONS,
  GUARD_PAUSE_OPTIONS,
  type GuardAlertKey,
  type GuardEvent,
  type GuardEventType,
} from '@/types'
import { GuardCameraSection } from './components/GuardCameraSection'
import { GuardLevelSelector } from './components/GuardLevelSelector'
import { GuardSection, GuardSwitch } from './components/GuardSection'

const alertOptions: Array<{ key: GuardAlertKey; label: string; description: string }> = [
  { key: 'visibility', label: '页面离开提醒', description: '离开自习页面或切换窗口时给出轻提示。' },
  { key: 'idle', label: '无交互提醒', description: '长时间没有操作时温和询问是否还在专注。' },
  { key: 'focusComplete', label: '专注完成提醒', description: '一段专注结束时提示可以稍作休息。' },
  { key: 'breakComplete', label: '休息结束提醒', description: '休息结束时提示准备好继续。' },
]

const eventLabels: Record<GuardEventType, string> = {
  PAGE_HIDDEN: '离开页面',
  PAGE_VISIBLE: '返回页面',
  WINDOW_BLUR: '窗口失焦',
  WINDOW_FOCUS: '窗口聚焦',
  IDLE_REMINDER: '无交互提醒',
  FOCUS_REMINDER: '专注提醒',
  BREAK_REMINDER: '休息提醒',
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** 监督官设置页：Study Guard。只展示真实状态，不使用占位数据。 */
export function GuardPage() {
  const scopeId = useUserStore((state) => state.scopeId)
  const hydrate = useGuardStore((state) => state.hydrate)
  const hydrated = useGuardStore((state) => state.hydrated)
  const enabled = useGuardStore((state) => state.enabled)
  const setEnabled = useGuardStore((state) => state.setEnabled)
  const setAlert = useGuardStore((state) => state.setAlert)
  const settings = useGuardStore((state) => state.settings)
  const reminderInterval = settings?.reminderInterval ?? 20
  const setReminderInterval = useGuardStore((state) => state.setReminderInterval)
  const isPaused = useGuardStore((state) => state.isPaused)
  const pausedUntil = useGuardStore((state) => state.pausedUntil)
  const pauseFor = useGuardStore((state) => state.pauseFor)
  const resume = useGuardStore((state) => state.resume)

  const [events, setEvents] = useState<GuardEvent[]>([])

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  useEffect(() => {
    if (!scopeId) return
    let cancelled = false
    void getRecentGuardEvents(scopeId, 12).then((rows) => {
      if (!cancelled) setEvents(rows)
    })
    return () => {
      cancelled = true
    }
  }, [scopeId])

  return (
    <div className="mx-auto w-full max-w-3xl fade-in">
      <p className="text-xs text-accent">监督官</p>
      <h1 className="mt-3 font-cn-serif text-5xl leading-none text-ink sm:text-6xl">监督官</h1>
      <p className="mt-4 font-cn-serif text-xl text-ink">做你专注时的温柔伙伴。</p>
      <p className="mt-1 text-sm text-muted">温柔地陪伴你保持专注。</p>

      <div className="mt-10 space-y-10">
        <GuardSection
          title="总开关"
          description="关闭后不再进行任何检测与提醒，摄像头辅助会立即释放。学习计时器不受影响。"
        >
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-4 shadow-soft">
            <span className="text-sm text-ink">{enabled ? '监督官已开启' : '监督官已关闭'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="监督官总开关"
              onClick={() => void setEnabled(!enabled)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                enabled ? 'bg-accent' : 'bg-surface'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute left-1 h-5 w-5 rounded-full bg-paper shadow-sm transition-transform ${
                  enabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          {!hydrated && <p className="mt-2 text-xs text-muted">正在读取本地设置…</p>}
        </GuardSection>

        <GuardSection title="监督强度" description="切换后立即生效，不会中断当前计时。">
          <GuardLevelSelector />
        </GuardSection>

        <GuardSection title="提醒设置" description="每个提醒都可以单独关闭。">
          <div className="divide-y divide-line border-y border-line">
            {alertOptions.map((option) => (
              <GuardSwitch
                key={option.key}
                label={option.label}
                description={option.description}
                checked={settings?.[ALERT_FIELD[option.key]] ?? true}
                disabled={!enabled}
                onChange={(checked) => void setAlert(option.key, checked)}
              />
            ))}
          </div>

          <div className="mt-5">
            <p className="text-sm text-ink">无交互提醒间隔</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              连续无操作达到该时长后提醒一次。阅读、思考或做纸质笔记时同样适用。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {GUARD_IDLE_INTERVAL_OPTIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  aria-pressed={reminderInterval === minutes}
                  onClick={() => void setReminderInterval(minutes)}
                  disabled={!enabled}
                  className={`min-h-[44px] min-w-[64px] rounded-full border px-4 text-xs transition-colors press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40 ${
                    reminderInterval === minutes ? 'border-accent bg-sage text-accent-deep' : 'border-line text-muted hover:border-accent hover:text-ink'
                  }`}
                >
                  {minutes} 分钟
                </button>
              ))}
            </div>
          </div>
        </GuardSection>

        <GuardSection title="摄像头辅助" description="本版本只管理权限，不做任何画面识别。">
          <GuardCameraSection />
        </GuardSection>

        <GuardSection title="暂停监督" description="暂停期间不会弹出监督提醒，学习计时器照常运行。">
          <div className="flex flex-wrap items-center gap-2">
            {isPaused ? (
              <>
                <button
                  type="button"
                  onClick={resume}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  立即恢复
                </button>
                <span className="text-xs text-muted">
                  已暂停
                  {pausedUntil ? `，约 ${Math.max(0, Math.ceil((pausedUntil - Date.now()) / 60000))} 分钟后自动恢复` : ''}
                </span>
              </>
            ) : (
              <>
                {GUARD_PAUSE_OPTIONS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    onClick={() => pauseFor(minutes)}
                    disabled={!enabled}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-accent hover:bg-sage press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40"
                  >
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    暂停 {minutes} 分钟
                  </button>
                ))}
              </>
            )}
          </div>
        </GuardSection>

        <GuardSection
          title="监督记录"
          description="只记录事件类型与时间，不包含键盘输入、访问的网站或摄像头内容。"
        >
          {events.length === 0 ? (
            <p className="text-xs text-muted">还没有监督记录。开启监督官后会在这里显示真实事件。</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {events.map((event) => (
                <li key={event.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <span className="text-ink">{eventLabels[event.eventType]}</span>
                  <span className="text-muted">
                    {formatTime(event.occurredAt)}
                    {event.duration !== null && event.duration > 0 ? ` · 持续 ${event.duration} 秒` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </GuardSection>
      </div>
    </div>
  )
}

/** 提醒开关与设置字段的映射。 */
const ALERT_FIELD: Record<GuardAlertKey, 'visibilityAlert' | 'idleAlert' | 'focusCompleteAlert' | 'breakCompleteAlert'> = {
  visibility: 'visibilityAlert',
  idle: 'idleAlert',
  focusComplete: 'focusCompleteAlert',
  breakComplete: 'breakCompleteAlert',
}
