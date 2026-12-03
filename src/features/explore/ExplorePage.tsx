import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, X, Clock, Heart } from 'lucide-react'
import { studyScenes } from '@/features/scenes/data/studyScenes'
import {
  getFavoriteSceneIds,
  getRecentSceneIds,
  toggleSceneFavorite,
} from '@/db/scenes'
import { useUserStore } from '@/stores/userStore'
import { ExploreSceneCard } from './components/ExploreSceneCard'

/**
 * 场景探索页。
 *
 * 功能：列表、搜索、分类筛选、收藏、最近浏览。
 *
 * 数据边界：
 * - 场景素材来自全站统一的 studyScenes（演示素材，页面上有明确标注）。
 * - 收藏是真实用户数据，存 IndexedDB 并参与云端同步。
 * - 最近浏览是本机浏览历史，按作用域隔离，不上云。
 */

/** 筛选项。 */
type FilterKey = 'all' | 'favorites' | 'recent' | string

export function ExplorePage() {
  const scopeId = useUserStore((state) => state.scopeId)

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [collection, setCollection] = useState<FilterKey>('all')
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [recentIds, setRecentIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  // 作用域变化（切换账号）时重新读取收藏与最近浏览。
  useEffect(() => {
    let cancelled = false
    setFavoriteIds([])
    setRecentIds([])
    if (!scopeId) return () => {
      cancelled = true
    }
    void getFavoriteSceneIds(scopeId)
      .then((ids) => {
        if (!cancelled) setFavoriteIds(ids)
      })
      .catch(() => {
        if (!cancelled) setError('收藏读取失败，请稍后重试')
      })
    setRecentIds(getRecentSceneIds(scopeId))
    return () => {
      cancelled = true
    }
  }, [scopeId])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const scene of studyScenes) set.add(scene.category)
    return Array.from(set)
  }, [])

  const filteredScenes = useMemo(() => {
    const keyword = query.trim().toLowerCase()

    return studyScenes.filter((scene) => {
      // 分类筛选
      if (category !== 'all' && scene.category !== category) return false

      // 集合筛选
      if (collection === 'favorites' && !favoriteIds.includes(scene.id)) return false
      if (collection === 'recent' && !recentIds.includes(scene.id)) return false

      // 搜索：匹配名称、描述、分类与标签
      if (!keyword) return true
      const haystack = [
        scene.name,
        scene.description,
        scene.category,
        ...scene.tags,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(keyword)
    })
  }, [category, collection, favoriteIds, recentIds, query])

  const handleToggleFavorite = useCallback(
    async (sceneId: string) => {
      if (!scopeId) return
      try {
        const result = await toggleSceneFavorite(scopeId, sceneId)
        setFavoriteIds((current) =>
          result.favorited
            ? Array.from(new Set([...current, sceneId]))
            : current.filter((id) => id !== sceneId),
        )
      } catch {
        setError('收藏操作失败，请稍后重试')
      }
    },
    [scopeId],
  )

  const hasFilter = category !== 'all' || collection !== 'all' || query.trim() !== ''

  return (
    <main className="mx-auto w-full max-w-[1440px] px-5 pb-28 pt-10 sm:px-8 sm:pt-14 lg:px-12">
      {/* 页头 */}
      <header className="border-b border-line pb-6">
        <p className="text-xs font-medium text-accent-deep">场景</p>
        <h1 className="mt-3 font-cn-serif text-4xl leading-tight text-ink sm:text-5xl">
          挑一个想待的地方
        </h1>
        <p className="mt-4 max-w-2xl text-sm text-muted sm:text-base">
          选一个此刻心情相符的空间，慢慢进入专注。
        </p>
      </header>

      {/* 搜索 */}
      <div className="mt-6">
        <label htmlFor="scene-search" className="sr-only">
          搜索场景
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="scene-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索场景名称、氛围或标签…"
            className="w-full rounded-lg border border-line bg-card py-3 pl-11 pr-11 text-sm text-ink shadow-soft placeholder:text-muted focus-visible:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清除搜索"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-sage hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 集合 + 分类筛选 */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="场景集合">
          <FilterChip active={collection === 'all'} onClick={() => setCollection('all')}>
            全部场景
          </FilterChip>
          <FilterChip
            active={collection === 'favorites'}
            onClick={() => setCollection('favorites')}
            icon={<Heart className="h-3 w-3" aria-hidden="true" />}
          >
            我的收藏 {favoriteIds.length > 0 && `(${favoriteIds.length})`}
          </FilterChip>
          <FilterChip
            active={collection === 'recent'}
            onClick={() => setCollection('recent')}
            icon={<Clock className="h-3 w-3" aria-hidden="true" />}
          >
            最近浏览
          </FilterChip>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="场景分类">
          <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
            全部分类
          </FilterChip>
          {categories.map((item) => (
            <FilterChip key={item} active={category === item} onClick={() => setCategory(item)}>
              {item}
            </FilterChip>
          ))}
        </div>
      </div>

      {/* 结果计数与清空筛选 */}
      <div className="mt-6 flex items-center justify-between border-b border-line pb-3">
        <p className="text-xs text-muted" aria-live="polite">
          共 {filteredScenes.length} / {studyScenes.length} 个场景
        </p>
        {hasFilter && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
              setCollection('all')
            }}
            className="text-xs text-muted underline underline-offset-4 transition-colors hover:text-ink focus-visible:text-ink"
          >
            清除筛选
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-line bg-blush px-4 py-3 text-xs text-ink">
          {error}
        </p>
      )}

      {/* 列表 */}
      {filteredScenes.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3">
          {filteredScenes.map((scene, index) => (
            <ExploreSceneCard
              key={scene.id}
              scene={scene}
              index={index}
              favorited={favoriteIds.includes(scene.id)}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      ) : (
        <div className="mt-16 rounded-2xl border border-line bg-card px-6 py-16 text-center shadow-soft">
          <p className="font-cn-serif text-3xl text-ink">这里还是空的</p>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted">
            {collection === 'favorites'
              ? '你还没有收藏任何场景。点击卡片右上角的心形按钮，把喜欢的空间存起来。'
              : collection === 'recent'
                ? '最近浏览还是空的。打开任意场景详情页后，这里会记录你的足迹。'
                : '没有符合当前筛选条件的场景。试试换一个关键词或清除筛选。'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
              setCollection('all')
            }}
            className="press mt-6 rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            清除筛选
          </button>
        </div>
      )}

      <p className="mt-10 text-xs text-muted">示例场景 · 图片均为演示素材（来自 Unsplash）</p>
    </main>
  )
}

interface FilterChipProps {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  icon?: React.ReactNode
}

/** 筛选按钮；使用 aria-pressed 表达选中状态。 */
function FilterChip({ active, onClick, children, icon }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        active
          ? 'border-accent bg-accent text-white'
          : 'border-line bg-card text-muted hover:border-accent hover:text-ink'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}
