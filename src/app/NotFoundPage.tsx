import { Link } from 'react-router-dom'
import { PagePlaceholder } from '@/components/common'

export function NotFoundPage() {
  return (
    <div>
      <PagePlaceholder title="页面走丢了" description="这里空空的，检查一下地址，或者回首页继续逛逛。" route="*" />
      <Link
        to="/"
        className="press mt-6 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white shadow-soft hover:bg-accent-deep"
      >
        返回首页
      </Link>
    </div>
  )
}
