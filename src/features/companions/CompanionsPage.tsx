import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCompanionStore, useRoomStore } from '@/stores'
import type { Companion, CompanionStyle, InteractionLevel } from '@/types'
import { actionLabels } from './hooks/useCompanionAction'

const filters: Array<{ id: 'all' | CompanionStyle; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'real', label: 'Real' },
  { id: 'anime', label: 'Anime' },
  { id: 'pixel', label: 'Pixel' },
  { id: '3d', label: '3D' },
]

const actionKeys: Array<keyof Companion['assets']> = ['idle', 'studying', 'resting', 'completed', 'interrupted']

export function CompanionsPage() {
  const catalog = useCompanionStore((state) => state.catalog)
  const configs = useCompanionStore((state) => state.configs)
  const hydrate = useCompanionStore((state) => state.hydrate)
  const add = useCompanionStore((state) => state.add)
  const remove = useCompanionStore((state) => state.remove)
  const update = useCompanionStore((state) => state.update)
  const roomId = useRoomStore((state) => state.roomId)
  const [filter, setFilter] = useState<'all' | CompanionStyle>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  const filtered = catalog.filter((companion) => filter === 'all' || companion.style === filter)
  const selected = catalog.find((companion) => companion.id === selectedId) ?? null

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="border-b border-line pb-6">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Companions</p>
        <h1 className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl">Quiet company.</h1>
        <p className="mt-4 max-w-2xl text-sm text-muted">选择一位安静的同伴，加入你的自习室。人物只是陪伴，场景始终是主体。</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="人物风格筛选">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={`min-h-[44px] border px-4 text-[11px] uppercase tracking-[0.16em] transition-colors ${
              filter === item.id ? 'border-ink bg-ink text-paper' : 'border-line text-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 border border-dashed border-line p-8 text-sm text-muted">这个风格暂时没有可用人物，素材准备好后会自动出现。</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {filtered.map((companion) => (
            <button
              key={companion.id}
              type="button"
              onClick={() => setSelectedId(companion.id)}
              className="border border-line bg-card p-4 text-left transition-colors hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
            >
              <div className="flex h-32 items-center justify-center bg-surface">
                <img
                  src={companion.avatarUrl}
                  alt={companion.name}
                  decoding="async"
                  loading="lazy"
                  className="h-full w-auto object-contain"
                />
              </div>
              <p className="mt-3 text-[10px] uppercase tracking-[0.18em] text-accent">{companion.style}</p>
              <p className="mt-1 font-editorial text-2xl text-ink">{companion.name}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted">{companion.description}</p>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <section aria-label="人物详情" className="mt-10 border border-line bg-card p-5 sm:p-7">
          <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
            <div className="flex h-64 items-center justify-center bg-surface">
              <img
                src={selected.avatarUrl}
                alt={selected.name}
                decoding="async"
                className="h-full w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-accent">{selected.style} · {selected.englishName}</p>
              <h2 className="mt-2 font-editorial text-4xl text-ink">{selected.name}</h2>
              <p className="mt-3 font-cn-serif text-sm leading-6 text-muted">{selected.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {selected.personality.map((trait) => (
                  <span key={trait} className="border border-line px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-muted">{trait}</span>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted">适配场景：{selected.suitableFor.join(' / ')}</p>
              {selected.assetNote && <p className="mt-2 text-xs text-muted">{selected.assetNote}</p>}

              <div className="mt-5 flex flex-wrap gap-2">
                {actionKeys.map((key) => {
                  const url = selected.assets[key]
                  return (
                    <div key={key} className="w-16 text-center">
                      <div className="flex h-20 items-center justify-center border border-line bg-surface">
                        {url ? <img
                            src={url}
                            alt={`${selected.name} ${key}`}
                            decoding="async"
                            loading="lazy"
                            className="h-full w-auto object-contain"
                          /> : <span className="text-[9px] text-muted">N/A</span>}
                      </div>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.1em] text-muted">{actionLabels[key as keyof typeof actionLabels] ?? key}</p>
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => void add(selected.id, roomId)}
                className="mt-6 min-h-[44px] border border-ink px-5 text-[11px] uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper"
              >
                Add to my room
              </button>
              {configs.some((config) => config.companionId === selected.id) && (
                <span className="ml-3 text-xs text-muted">已在我的陪伴人物中</span>
              )}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="my-companions" className="mt-14">
        <h2 id="my-companions" className="border-b border-line pb-3 text-[10px] uppercase tracking-[0.22em] text-muted">
          My companions · {configs.length}
        </h2>
        {configs.length === 0 ? (
          <p className="mt-6 text-sm text-muted">还没有添加陪伴人物。</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {configs.map((config) => {
              const companion = catalog.find((item) => item.id === config.companionId)
              return (
                <li key={config.id} className="flex flex-wrap items-center gap-3 py-4">
                  <img src={companion?.avatarUrl} alt="" className="h-12 w-12 object-contain" />
                  <div className="min-w-[140px] flex-1">
                    <p className="text-sm text-ink">{companion?.name ?? config.companionId}</p>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-muted">{config.roomId ? '房间专属' : '全局'}</p>
                  </div>
                  <label className="text-xs text-muted">
                    互动频率
                    <select
                      value={config.interactionLevel}
                      onChange={(event) => update(config.id, { interactionLevel: event.target.value as InteractionLevel })}
                      className="ml-2 min-h-[40px] border border-line bg-card px-2 text-xs text-ink"
                    >
                      <option value="quiet">Quiet</option>
                      <option value="gentle">Gentle</option>
                      <option value="active">Active</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => update(config.id, { zIndex: 0 })}
                    title="将层级设为 0，人物会显示在其他人物后方"
                    className="min-h-[40px] px-3 text-xs text-muted hover:text-ink"
                  >
                    置于底层
                  </button>
                  <button type="button" onClick={() => void remove(config.id)} className="min-h-[40px] px-3 text-xs text-muted hover:text-ink">
                    移除
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <Link to="/explore" className="mt-10 inline-block border-b border-ink pb-1 text-[11px] uppercase tracking-[0.16em] text-ink">
        返回场景
      </Link>
    </div>
  )
}
