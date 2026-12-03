import { useCallback, useEffect, useState } from 'react'
import { Monitor, Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import { getPreferences, updatePreferences } from '@/db'
import { ambienceTracks, musicTracks } from '@/services/audio/assets'
import { usePreferencesStore } from '@/stores/preferencesStore'
import { useUserStore } from '@/stores/userStore'
import { useAmbienceStore, useMusicStore } from '@/stores'
import type { UserPreferencesRecord } from '@/types'

/**
 * 设置页。
 *
 * 所有设置项都真实写入 IndexedDB 的 userPreferences 表（按当前数据作用域隔离），
 * 并纳入云端同步（user_preferences 表）。
 *
 * 主题与「减少动效」会立即作用于整个应用（由 useThemePreference 监听内存镜像），
 * 音频设置会同步到环境音与音乐播放器。
 */

/** 每日专注目标的可选值（分钟）。 */
const GOAL_OPTIONS = [30, 60, 90, 120, 180, 240]

export function SettingsPage() {
  const scopeId = useUserStore((state) => state.scopeId)
  const preferences = usePreferencesStore((state) => state.preferences)
  const setPreferences = usePreferencesStore((state) => state.setPreferences)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // 作用域变化（切换账号）时重新读取该账号的偏好。
  useEffect(() => {
    let cancelled = false
    if (!scopeId) return () => {
      cancelled = true
    }
    void getPreferences(scopeId)
      .then((record) => {
        if (!cancelled) setPreferences(record)
      })
      .catch(() => {
        if (!cancelled) setError('偏好读取失败，请刷新后重试')
      })
    return () => {
      cancelled = true
    }
  }, [scopeId, setPreferences])

  /**
   * 写入偏好：先落库，成功后再更新内存镜像。
   * 写库失败时保持界面上的旧值，并明确报错，不假装保存成功。
   */
  const persist = useCallback(
    async (
      patch: Partial<Pick<UserPreferencesRecord, 'theme' | 'locale' | 'reduceMotion' | 'soundVolume' | 'ambienceEnabled' | 'ambienceId' | 'ambienceVolume' | 'musicId' | 'musicVolume' | 'dailyGoalMinutes'>>,
      label: string,
    ) => {
      if (!scopeId) return
      setSaving(label)
      setError(null)
      try {
        const next = await updatePreferences(scopeId, patch)
        setPreferences(next)
      } catch {
        setError(`${label}保存失败，请稍后重试`)
      } finally {
        setSaving(null)
      }
    },
    [scopeId, setPreferences],
  )

  const handleTheme = useCallback(
    (theme: UserPreferencesRecord['theme']) => {
      void persist({ theme }, '主题')
    },
    [persist],
  )

  const handleAmbienceVolume = useCallback(
    (volume: number) => {
      // 音量拖动需要即时反馈，因此先更新 store 与本地偏好，节流写库另行处理。
      useAmbienceStore.getState().setVolume(volume)
      useMusicStore.getState().setVolume(volume)
    },
    [],
  )

  if (!preferences) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Settings</p>
        <h1 className="mt-3 font-editorial text-5xl text-ink">正在读取设置…</h1>
        {error && (
          <p role="alert" className="mt-6 border border-line bg-surface px-4 py-3 text-sm text-ink">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl pb-24">
      <header className="border-b border-line pb-6">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Settings</p>
        <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">
          Preferences.
        </h1>
        <p className="mt-4 font-editorial text-lg italic text-muted">
          这些设置保存在本机，登录后会同步到你的账号。
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="mt-6 border border-line bg-surface px-4 py-3 text-sm text-ink"
        >
          {error}
        </p>
      )}

      {/* ---------------------------------------------------------- 主题 */}
      <SettingsSection title="外观" description="主题会立即应用到整个应用。">
        <div className="grid gap-2 sm:grid-cols-3">
          <ChoiceCard
            active={preferences.theme === 'light'}
            onClick={() => handleTheme('light')}
            icon={<Sun className="h-4 w-4" aria-hidden="true" />}
            label="浅色"
          />
          <ChoiceCard
            active={preferences.theme === 'dark'}
            onClick={() => handleTheme('dark')}
            icon={<Moon className="h-4 w-4" aria-hidden="true" />}
            label="深色"
          />
          <ChoiceCard
            active={preferences.theme === 'system'}
            onClick={() => handleTheme('system')}
            icon={<Monitor className="h-4 w-4" aria-hidden="true" />}
            label="跟随系统"
          />
        </div>
      </SettingsSection>

      {/* ---------------------------------------------------------- 语言 */}
      <SettingsSection title="语言" description="界面文案的语言偏好。">
        <div className="grid gap-2 sm:grid-cols-2">
          <ChoiceCard
            active={preferences.locale === 'zh-CN'}
            onClick={() => void persist({ locale: 'zh-CN' }, '语言')}
            label="简体中文"
          />
          <ChoiceCard
            active={preferences.locale === 'en-US'}
            onClick={() => void persist({ locale: 'en-US' }, '语言')}
            label="English"
          />
        </div>
        <p className="mt-3 text-xs text-muted">
          当前界面文案仍以中文为主；语言偏好会随账号同步，为后续多语言适配预留。
        </p>
      </SettingsSection>

      {/* ---------------------------------------------------------- 声音 */}
      <SettingsSection title="声音" description="环境音与背景音乐的音量设置。">
        <div className="space-y-5">
          <VolumeRow
            label="环境音音量"
            value={preferences.ambienceVolume}
            onChange={(value) => handleAmbienceVolume(value)}
          />
          <VolumeRow
            label="背景音乐音量"
            value={preferences.musicVolume}
            onChange={(value) => useMusicStore.getState().setVolume(value)}
          />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">默认环境音</span>
            <select
              value={preferences.ambienceId ?? ''}
              onChange={(event) =>
                void persist({ ambienceId: event.target.value || null }, '默认环境音')
              }
              className="mt-2 w-full border border-line bg-surface/50 px-3 py-2.5 text-sm text-ink focus-visible:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <option value="">无</option>
              {ambienceTracks.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted">默认背景音乐</span>
            <select
              value={preferences.musicId ?? ''}
              onChange={(event) => void persist({ musicId: event.target.value || null }, '默认背景音乐')}
              className="mt-2 w-full border border-line bg-surface/50 px-3 py-2.5 text-sm text-ink focus-visible:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <option value="">无</option>
              {musicTracks.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </SettingsSection>

      {/* ---------------------------------------------------------- 专注 */}
      <SettingsSection title="专注" description="每日专注目标，用于首页的进度统计。">
        <div className="flex flex-wrap gap-2">
          {GOAL_OPTIONS.map((minutes) => (
            <ChoiceCard
              key={minutes}
              active={preferences.dailyGoalMinutes === minutes}
              onClick={() => void persist({ dailyGoalMinutes: minutes }, '每日目标')}
              label={`${minutes} 分钟`}
            />
          ))}
        </div>
      </SettingsSection>

      {/* ---------------------------------------------------------- 动效 */}
      <SettingsSection title="动效" description="关闭过渡与动画，适合对动效敏感的用户。">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={preferences.reduceMotion}
            onChange={(event) => void persist({ reduceMotion: event.target.checked }, '减少动效')}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#222321]"
          />
          <span>
            <span className="block text-sm text-ink">减少动效</span>
            <span className="mt-1 block text-xs text-muted">
              关闭页面过渡、悬停动画与加载动效。
            </span>
          </span>
        </label>
      </SettingsSection>

      <p className="mt-10 text-[10px] uppercase tracking-[0.2em] text-muted">
        {saving ? `正在保存 ${saving}…` : '所有更改已保存'}
      </p>
    </div>
  )
}

interface SettingsSectionProps {
  title: string
  description: string
  children: React.ReactNode
}

/** 设置分区。 */
function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <section className="mt-10 border-b border-line pb-8">
      <h2 className="font-editorial text-2xl text-ink">{title}</h2>
      <p className="mt-1 text-xs text-muted">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  )
}

interface ChoiceCardProps {
  active: boolean
  onClick: () => void
  label: string
  icon?: React.ReactNode
}

/** 单选卡片按钮。 */
function ChoiceCard({ active, onClick, label, icon }: ChoiceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center justify-center gap-2 border px-4 py-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        active
          ? 'border-ink bg-ink text-paper'
          : 'border-line text-ink hover:border-ink'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

interface VolumeRowProps {
  label: string
  value: number
  onChange: (value: number) => void
}

/** 音量滑块。 */
function VolumeRow({ label, value, onChange }: VolumeRowProps) {
  const percent = Math.round(value * 100)
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.2em] text-muted">{label}</span>
        <span className="text-xs text-muted">{percent}%</span>
      </div>
      <div className="mt-2 flex items-center gap-3">
        {percent === 0 ? (
          <VolumeX className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        )}
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={percent}
          onChange={(event) => onChange(Number(event.target.value) / 100)}
          aria-label={label}
          className="w-full accent-[#222321]"
        />
      </div>
    </div>
  )
}
