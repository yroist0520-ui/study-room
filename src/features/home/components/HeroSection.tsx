import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { heroScene } from '../data/scenes'
import { FeaturedScene } from './FeaturedScene'

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="pt-14 sm:pt-20 lg:pt-24">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-sage px-3.5 py-1.5 text-xs font-medium text-accent-deep">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          一处安静专注的角落
        </span>

        <h1
          id="hero-title"
          className="mt-5 font-editorial text-[clamp(3rem,8vw,7rem)] leading-[0.95] tracking-[-0.02em] text-ink"
        >
          <span className="block">Find your</span>
          <span className="block italic">quiet place.</span>
        </h1>

        <div className="mt-8 flex flex-col gap-6 border-t border-line pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-cn-serif text-xl leading-8 text-ink sm:text-2xl">
              为自己留一段安静的时间，记录每一次专注。
            </p>
            <p className="mt-2 text-sm text-muted">选择喜欢的空间，慢慢进入状态。</p>
          </div>

          <Link
            to="/room/private"
            className="press group inline-flex w-fit items-center gap-3 rounded-full bg-accent px-7 py-3.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-accent-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            进入自习室
            <ArrowUpRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <FeaturedScene scene={heroScene} />
      </div>
    </section>
  )
}
