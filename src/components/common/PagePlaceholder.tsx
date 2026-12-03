interface PagePlaceholderProps {
  title: string
  description: string
  /** 展示在占位卡片中的路由模式，例如 /scene/:sceneId */
  route: string
}

/**
 * 第一阶段统一的页面占位组件。
 * 仅说明路由已接通，不提供任何模拟业务数据或假功能。
 */
export function PagePlaceholder({ title, description, route }: PagePlaceholderProps) {
  return (
    <section aria-labelledby="page-title" className="mx-auto max-w-3xl">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Study Room · 第一阶段</p>
      <h1 id="page-title" className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-6 text-muted">{description}</p>

      <div className="mt-8 rounded-2xl border border-dashed border-line bg-card p-5 sm:p-7">
        <p className="text-sm text-muted">
          路由{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-ink">{route}</code>{' '}
          已接通，界面与交互将在后续阶段实现。
        </p>
        <p className="mt-3 text-xs text-muted">当前阶段仅完成基础设施：路由、状态管理、游客身份与本地数据库。</p>
      </div>
    </section>
  )
}
