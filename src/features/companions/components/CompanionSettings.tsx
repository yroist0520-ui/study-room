import { Link } from 'react-router-dom'
import { actionLabels, useCompanionAction } from '../hooks/useCompanionAction'
import { useCompanionStore, useRoomStore } from '@/stores'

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
        <span className="text-[10px] uppercase tracking-[0.18em] text-white/45">Action · {actionLabels[action]}</span>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          aria-pressed={editing}
          className={`min-h-[40px] border px-3 text-[10px] uppercase tracking-[0.14em] ${
            editing ? 'border-white/70 bg-white/15 text-white' : 'border-white/25 text-white/60'
          }`}
        >
          {editing ? 'Done editing' : 'Edit position'}
        </button>
      </div>

      {configs.length === 0 && (
        <p className="text-xs text-white/55">这个房间还没有陪伴人物。前往人物页添加。</p>
      )}

      {configs.map((config) => {
        const companion = catalog.find((item) => item.id === config.companionId)
        return (
          <div key={config.id} className="space-y-3 border border-white/15 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-editorial text-xl">{companion?.name ?? config.companionId}</p>
              <button
                type="button"
                onClick={() => void remove(config.id)}
                className="min-h-[40px] px-2 text-[10px] uppercase tracking-[0.14em] text-white/50 hover:text-white"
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
              <span className="text-[10px] uppercase tracking-[0.16em] text-white/40">Size · {config.scale.toFixed(2)}</span>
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
              className="min-h-[40px] border border-white/20 px-3 text-[10px] uppercase tracking-[0.14em] text-white/60"
            >
              恢复默认位置
            </button>
          </div>
        )
      })}

      <Link
        to="/companions"
        className="inline-flex min-h-[44px] items-center border border-white/40 px-4 text-[10px] uppercase tracking-[0.16em] text-white"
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
      className={`min-h-[40px] border px-3 text-[10px] uppercase tracking-[0.12em] ${
        value ? 'border-white/70 bg-white/15 text-white' : 'border-white/20 text-white/55'
      }`}
    >
      {label}
    </button>
  )
}
