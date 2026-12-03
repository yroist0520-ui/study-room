import { DEMO_DATA_NOTICE, demoScenes } from '../data/scenes'
import { SceneCard } from './SceneCard'

export function SceneExploreGrid() {
  return (
    <section aria-labelledby="explore-title" className="mt-24 sm:mt-32">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-accent">02 / Spaces</p>
            <h2
              id="explore-title"
              className="mt-3 font-editorial text-5xl leading-none text-ink sm:text-6xl lg:text-7xl"
            >
              Explore spaces.
            </h2>
          </div>
          <p className="font-editorial text-lg italic text-muted">Choose a place that matches your mood.</p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3">
          {demoScenes.map((scene, index) => (
            <SceneCard key={scene.id} scene={scene} index={index} />
          ))}
        </div>

        <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-muted">{DEMO_DATA_NOTICE}</p>
      </div>
    </section>
  )
}
