import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { heroScene } from '../data/scenes'
import { FeaturedScene } from './FeaturedScene'

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="pt-14 sm:pt-20 lg:pt-24">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <p className="text-[10px] uppercase tracking-[0.34em] text-accent sm:text-xs">A quiet place to focus</p>

        <h1
          id="hero-title"
          className="mt-5 font-editorial text-[clamp(3.4rem,9vw,8rem)] leading-[0.9] tracking-[-0.025em] text-ink"
        >
          <span className="block">Find your</span>
          <span className="block italic">quiet place.</span>
        </h1>

        <div className="mt-8 flex flex-col gap-6 border-t border-line pt-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-editorial text-xl italic leading-8 text-muted sm:text-2xl">
              A little space for focus, reflection and growth.
            </p>
            <p className="mt-2 font-cn-serif text-sm text-muted">为自己留一段安静的时间。</p>
          </div>

          <Link
            to="/room/private"
            className="group inline-flex w-fit items-center gap-3 border border-ink px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-ink transition-colors hover:bg-ink hover:text-paper active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Enter Study Room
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
