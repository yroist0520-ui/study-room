import { Link } from 'react-router-dom'
import { PagePlaceholder } from '@/components/common'

export function NotFoundPage() {
  return (
    <div>
      <PagePlaceholder title="页面不存在" description="请检查地址是否正确，或返回首页继续。" route="*" />
      <Link to="/" className="mt-6 inline-block rounded-lg bg-ink px-4 py-2 text-sm text-paper hover:opacity-80">
        返回首页
      </Link>
    </div>
  )
}
