import { useEffect, useState } from 'react'
import { Menu, UserRound, X } from 'lucide-react'
import { Link } from 'react-router-dom'

/** 首页顶部导航：移动端使用独立菜单，不把桌面导航压缩到手机。 */
export function HomeNavigation() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [])

  return (
    <header className="safe-top sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link
          to="/"
          className="font-editorial text-lg tracking-[0.22em] text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          STUDY ROOM
        </Link>

        <nav aria-label="首页主导航" className="hidden items-center gap-9 md:flex">
          <Link
            to="/explore"
            className="text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            Explore
          </Link>
          <Link
            to="/study/tasks"
            className="text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            My Study
          </Link>
          <a
            href="#about"
            className="text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            About
          </a>
          <Link
            to="/profile"
            aria-label="个人中心"
            className="text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            <UserRound className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
          aria-expanded={menuOpen}
          aria-controls="home-mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="home-mobile-menu"
          aria-label="首页移动端菜单"
          className="absolute inset-x-0 top-16 border-b border-line bg-paper px-5 pb-6 pt-2 md:hidden"
        >
          <Link
            to="/explore"
            onClick={() => setMenuOpen(false)}
            className="block border-b border-line py-3 font-editorial text-2xl text-ink"
          >
            Explore
          </Link>
          <Link
            to="/study/tasks"
            onClick={() => setMenuOpen(false)}
            className="block border-b border-line py-3 font-editorial text-2xl text-ink"
          >
            My Study
          </Link>
          <a href="#about" onClick={() => setMenuOpen(false)} className="block border-b border-line py-3 font-editorial text-2xl text-ink">
            About
          </a>
          <Link
            to="/profile"
            onClick={() => setMenuOpen(false)}
            className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Profile
          </Link>
        </nav>
      )}
    </header>
  )
}
