import { Link } from 'react-router-dom'
import { useCompanionAction } from '../hooks/useCompanionAction'
import { useCompanionStore, useRoomStore } from '@/stores'
import type { CompanionAction } from '@/types'

const actionLabels: Record<CompanionAction, string> = {
  idle: '待机中',
  studying: '学习中',
  resting: '休息中',
  completed: '完成专注',
  interrupted: '被打断',
}

/** 自习室内的轻量人物设置：显示、位置锁定、大小、第一视角可见性与移除。 */
export function CompanionSettings() {
  const configs = useCompanionStore((state) => state.configs)
  const catalog = useCompanionStore((state) => state.catalog)
  const update = useCompanionStore((state) => state.update)
  const remove = useCompanionStore((state) => state.remove)
  const editing = useRoomStore((state) => state.companionEditing)
  const setEditing = useRoomStore((state) => state.setCompanionEditing)
  const action = useCompanionAction()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <span className="text-xs text-white/45">当前动作 · {actionLabels[action]}</span>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          aria-pressed={editing}
          className={`min-h-[40px] rounded-full border px-4 text-xs transition-colors press ${
            editing ? 'border-white/70 bg-white/15 text-white' : 'border-white/25 text-white/60 hover:text-white'
          }`}
        >
          {editing ? '完成编辑' : '编辑位置'}
        </button>
      </div>

      {configs.length === 0 && (
        <p className="text-xs text-white/55">这个房间还没有陪伴人物。前往人物页添加。</p>
      )}

      {configs.map((config) => {
        const companion = catalog.find((item) => item.id === config.companionId)
        return (
          <div key={config.id} className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-cn-serif text-xl">{companion?.name ?? config.companionId}</p>
              <button
                type="button"
                onClick={() => void remove(config.id)}
                className="min-h-[40px] rounded-full px-3 text-xs text-white/50 transition-colors hover:text-white press"
              >
                移除
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Toggle label="显示" value={config.isVisible} onChange={(value) => update(config.id, { isVisible: value })} />
              <Toggle label="锁定位置" value={config.isLocked} onChange={(value) => update(config.id, { isLocked: value })} />
              <Toggle
                label="第一视角显示"
                value={config.showInFirstPerson}
                onChange={(value) => update(config.id, { showInFirstPerson: value })}
              />
            </div>
            <label className="block">
              <span className="text-xs text-white/40">大小 · {config.scale.toFixed(2)}</span>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.1}
                value={config.scale}
                onChange={(event) => update(config.id, { scale: Number(event.target.value) })}
                className="mt-2 w-full accent-white"
                aria-label={`${companion?.name ?? '人物'}大小`}
              />
            </label>
            <button
              type="button"
              onClick={() => update(config.id, { positionX: 0.78, positionY: 0.72 })}
              className="min-h-[40px] rounded-full border border-white/25 px-4 text-xs text-white/60 transition-colors hover:text-white press"
            >
              恢复默认位置
            </button>
          </div>
        )
      })}

      <Link
        to="/companions"
        className="inline-flex min-h-[44px] items-center rounded-full border border-white/40 px-5 text-sm text-white transition-colors hover:bg-white/10 press"
      >
        浏览人物
      </Link>
    </div>
  )
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={value}
      onClick={() => onChange(!value)}
      className={`min-h-[40px] rounded-full border px-4 text-xs transition-colors press ${
        value ? 'border-white/70 bg-white/15 text-white' : 'border-white/20 text-white/55 hover:text-white'
      }`}
    >
      {label}
    </button>
  )
}
