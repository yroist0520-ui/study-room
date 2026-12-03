import { NavLink } from 'react-router-dom'
import { mobileNavItems } from '@/components/navigation'

/** 底部导航展示名：底部空间有限，使用比侧栏更短的叫法。 */
const bottomNavLabels: Record<string, string> = {
  '/': '首页',
  '/explore': '探索',
  '/study/tasks': '任务',
  '/statistics': '统计',
  '/profile': '我的',
}

/** 移动端底部导航占位，使用 safe-area 适配全面屏设备。 */
export function MobileBottomNav() {
  return (
    <nav
      aria-label="移动端主导航"
      className="fixed inset-x-0 bottom-0 z-30 rounded-t-2xl border-t border-line bg-card/95 shadow-soft backdrop-blur md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="grid grid-cols-5">
        {mobileNavItems.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `press flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] ${
                  isActive ? 'font-medium text-accent-deep' : 'text-muted'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{bottomNavLabels[to] ?? label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
