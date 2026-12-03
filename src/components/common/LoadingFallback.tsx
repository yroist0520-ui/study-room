/** 路由懒加载与启动阶段的统一加载态。 */
export function LoadingFallback() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent-deep" />
      <span className="text-sm text-muted">页面加载中…</span>
    </div>
  )
}
