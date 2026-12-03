import { Link } from 'react-router-dom'

export function HomeFooter() {
  return (
    <footer id="about" className="mt-24 border-t border-line sm:mt-32">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-editorial text-3xl tracking-[0.18em] text-ink sm:text-4xl">STUDY ROOM</p>
            <p className="mt-2 text-sm text-muted">Find your quiet place.</p>
            <p className="mt-6 max-w-sm font-cn-serif text-sm leading-7 text-muted">
              一个安静的线上自习室。选择喜欢的空间，留一段时间给自己。
            </p>
          </div>

          <nav aria-label="页脚导航" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
            <Link to="/explore" className="transition-colors hover:text-ink focus-visible:text-ink">
              场景探索
            </Link>
            <a href="#about" className="transition-colors hover:text-ink focus-visible:text-ink">
              关于
            </a>
            <Link to="/settings" className="transition-colors hover:text-ink focus-visible:text-ink">
              设置
            </Link>
          </nav>
        </div>

        <p className="mt-12 text-xs text-muted">示例图片素材来自 Unsplash</p>
      </div>
    </footer>
  )
}
