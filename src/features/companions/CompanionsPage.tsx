import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCompanionStore, useRoomStore } from '@/stores'
import type { Companion, CompanionStyle, InteractionLevel } from '@/types'

const filters: Array<{ id: 'all' | CompanionStyle; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'real', label: '写实' },
  { id: 'anime', label: '动漫' },
  { id: 'pixel', label: '像素' },
  { id: '3d', label: '3D' },
]

const actionKeys: Array<keyof Companion['assets']> = ['idle', 'studying', 'resting', 'completed', 'interrupted']

const styleLabels: Record<CompanionStyle, string> = {
  real: '写实',
  anime: '动漫',
  pixel: '像素',
  '3d': '3D',
}

const actionLabels: Record<(typeof actionKeys)[number], string> = {
  idle: '待机中',
  studying: '学习中',
  resting: '休息中',
  completed: '完成专注',
  interrupted: '被打断',
}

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
    <div className="mx-auto w-full max-w-5xl fade-in">
      <div className="border-b border-line pb-6">
        <p className="text-xs text-accent">陪伴人物</p>
        <h1 className="mt-3 font-cn-serif text-5xl leading-none text-ink sm:text-6xl">安静的陪伴</h1>
        <p className="mt-4 max-w-2xl text-sm text-muted">选择一位安静的同伴，加入你的自习室。人物只是陪伴，场景始终是主体。</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="人物风格筛选">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={`min-h-[44px] rounded-full border px-4 text-sm transition-colors press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              filter === item.id ? 'border-accent bg-sage text-accent-deep' : 'border-line text-muted hover:border-accent hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed border-line p-8 text-sm text-muted">这个风格暂时没有可用人物，素材准备好后会自动出现。</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {filtered.map((companion) => (
            <button
              key={companion.id}
              type="button"
              onClick={() => setSelectedId(companion.id)}
              className="rounded-2xl border border-line bg-card p-4 text-left shadow-soft transition-colors hover-lift hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="flex h-32 items-center justify-center rounded-lg bg-surface">
                <img
                  src={companion.avatarUrl}
                  alt={companion.name}
                  decoding="async"
                  loading="lazy"
                  className="h-full w-auto object-contain"
                />
              </div>
              <p className="mt-3"><span className="rounded-full bg-sage px-2.5 py-0.5 text-[11px] text-accent-deep">{styleLabels[companion.style]}</span></p>
              <p className="mt-2 font-cn-serif text-2xl text-ink">{companion.name}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted">{companion.description}</p>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <section aria-label="人物详情" className="mt-10 rounded-2xl border border-line bg-card p-5 shadow-soft rise-in sm:p-7">
          <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
            <div className="flex h-64 items-center justify-center rounded-lg bg-surface">
              <img
                src={selected.avatarUrl}
                alt={selected.name}
                decoding="async"
                className="h-full w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-xs text-accent">{styleLabels[selected.style]} · {selected.englishName}</p>
              <h2 className="mt-2 font-cn-serif text-4xl text-ink">{selected.name}</h2>
              <p className="mt-3 font-cn-serif text-sm leading-6 text-muted">{selected.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {selected.personality.map((trait) => (
                  <span key={trait} className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] text-ink/75">{trait}</span>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted">适配场景：{selected.suitableFor.join(' / ')}</p>
              {selected.assetNote && <p className="mt-2 text-xs text-muted">{selected.assetNote}</p>}

              <div className="mt-5 flex flex-wrap gap-2">
                {actionKeys.map((key) => {
                  const url = selected.assets[key]
                  return (
                    <div key={key} className="w-16 text-center">
                      <div className="flex h-20 items-center justify-center rounded-lg border border-line bg-surface">
                        {url ? <img
                            src={url}
                            alt={`${selected.name} ${key}`}
                            decoding="async"
                            loading="lazy"
                            className="h-full w-auto object-contain"
                          /> : <span className="text-[10px] text-muted">暂无</span>}
                      </div>
                      <p className="mt-1 text-[10px] text-muted">{actionLabels[key as keyof typeof actionLabels] ?? key}</p>
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => void add(selected.id, roomId)}
                className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-accent px-5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep press focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                加入我的房间
              </button>
              {configs.some((config) => config.companionId === selected.id) && (
                <span className="ml-3 text-xs text-muted">已在我的陪伴人物中</span>
              )}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="my-companions" className="mt-14">
        <h2 id="my-companions" className="border-b border-line pb-3 text-xs text-muted">
          我的陪伴人物 · {configs.length}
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
                    <p><span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] text-ink/70">{config.roomId ? '房间专属' : '全局'}</span></p>
                  </div>
                  <label className="text-xs text-muted">
                    互动频率
                    <select
                      value={config.interactionLevel}
                      onChange={(event) => update(config.id, { interactionLevel: event.target.value as InteractionLevel })}
                      className="ml-2 min-h-[40px] rounded-lg border border-line bg-card px-2 text-xs text-ink focus-visible:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <option value="quiet">安静</option>
                      <option value="gentle">轻柔</option>
                      <option value="active">活跃</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => update(config.id, { zIndex: 0 })}
                    title="将层级设为 0，人物会显示在其他人物后方"
                    className="min-h-[40px] rounded-full px-3 text-xs text-muted transition-colors hover:text-ink"
                  >
                    置于底层
                  </button>
                  <button type="button" onClick={() => void remove(config.id)} className="min-h-[40px] rounded-full px-3 text-xs text-muted transition-colors hover:text-ink">
                    移除
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <Link to="/explore" className="mt-10 inline-flex min-h-[44px] items-center rounded-full border border-line px-5 text-sm text-ink transition-colors hover:border-accent hover:bg-sage press">
        返回场景
      </Link>
    </div>
  )
}
