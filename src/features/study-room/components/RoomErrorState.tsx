import { Link } from 'react-router-dom'

interface RoomErrorStateProps {
  title?: string
  message: string
}

/** 房间或场景不可用时的明确错误页，不回退到伪造场景。 */
export function RoomErrorState({ title = 'Room unavailable', message }: RoomErrorStateProps) {
  return (
    <div className="flex h-dvh min-h-dvh w-full items-center justify-center bg-[#111210] px-6 text-white">
      <div className="max-w-md text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/45">STUDY ROOM</p>
        <h1 className="mt-4 font-editorial text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-4 font-cn-serif text-sm leading-6 text-white/55">{message}</p>
        <Link
          to="/explore"
          className="mt-8 inline-flex min-h-[44px] items-center border border-white/40 px-5 text-[11px] uppercase tracking-[0.18em] text-white transition-colors hover:bg-white hover:text-[#111210] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          Back to spaces
        </Link>
      </div>
    </div>
  )
}
