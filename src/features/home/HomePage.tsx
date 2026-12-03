import { HomeFooter, HeroSection, HomeNavigation, SceneExploreGrid, TodayFocus } from './components'

/** 首页：编辑式真实摄影布局，自带顶部导航与页脚，不使用第一阶段通用外壳导航。 */
export function HomePage() {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <HomeNavigation />
      <main>
        <HeroSection />
        <SceneExploreGrid />
        <TodayFocus />
      </main>
      <HomeFooter />
    </div>
  )
}
