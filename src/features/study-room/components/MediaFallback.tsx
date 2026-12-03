interface MediaFallbackProps {
  label: string
  title?: string
  detail?: string
}

/** 素材缺失或加载失败时的克制备用状态，不伪装成场景已经加载成功。 */
export function MediaFallback({ label, title = 'Scene unavailable', detail }: MediaFallbackProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#171816] px-6 text-center">
      <span className="font-editorial text-5xl leading-none text-white/25">{label.charAt(0)}</span>
      <p className="mt-4 text-[11px] uppercase tracking-[0.3em] text-white/70">{title}</p>
      <p className="mt-2 max-w-sm font-cn-serif text-sm leading-6 text-white/45">{detail ?? label}</p>
    </div>
  )
}
