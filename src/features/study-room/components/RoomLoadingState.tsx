/** 自习室加载态：保持场景主体色调，避免白屏闪烁。 */
export function RoomLoadingState({ label = '正在准备你的空间…' }: { label?: string }) {
  return (
    <div className="fade-in flex h-dvh min-h-dvh w-full flex-col items-center justify-center gap-4 bg-[#111210] text-white" role="status">
      <span className="h-6 w-6 animate-spin rounded-full border border-white/25 border-t-white/80" />
      <p className="text-xs text-white/60">{label}</p>
    </div>
  )
}
