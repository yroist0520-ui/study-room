import { Link } from 'react-router-dom'

interface RoomErrorStateProps {
  title?: string
  message: string
}

/** 房间或场景不可用时的明确错误页，不回退到伪造场景。 */
export function RoomErrorState({ title = '房间暂时无法进入', message }: RoomErrorStateProps) {
  return (
    <div className="fade-in flex h-dvh min-h-dvh w-full items-center justify-center bg-[#111210] px-6 text-white">
      <div className="max-w-md text-center">
        <p className="font-cn-serif text-xs text-white/45">自习室</p>
        <h1 className="mt-4 font-cn-serif text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-4 font-cn-serif text-sm leading-6 text-white/55">{message}</p>
        <Link
          to="/explore"
          className="press mt-8 inline-flex min-h-[44px] items-center rounded-full border border-line bg-card/90 px-6 text-sm text-ink transition-colors hover:border-accent hover:bg-sage focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          回到场景列表
        </Link>
      </div>
    </div>
  )
}
