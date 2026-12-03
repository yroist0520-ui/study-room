/** 自习室加载态：保持场景主体色调，避免白屏闪烁。 */
export function RoomLoadingState({ label = 'Preparing your space…' }: { label?: string }) {
  return (
    <div className="flex h-dvh min-h-dvh w-full flex-col items-center justify-center gap-4 bg-[#111210] text-white" role="status">
      <span className="h-6 w-6 animate-spin border border-white/25 border-t-white/80" />
      <p className="text-[10px] uppercase tracking-[0.3em] text-white/55">{label}</p>
    </div>
  )
}
