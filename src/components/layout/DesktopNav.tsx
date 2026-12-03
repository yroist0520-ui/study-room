import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { primaryNavItems } from '@/components/navigation'
import { useAppStore } from '@/stores'

/** 桌面端侧边导航占位。样式保持简单，后续阶段可独立替换。 */
export function DesktopNav() {
  const collapsed = useAppStore((state) => state.desktopNavCollapsed)
  const toggleDesktopNav = useAppStore((state) => state.toggleDesktopNav)

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-paper transition-[width] duration-200 md:flex md:flex-col ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-deep text-[11px] font-semibold text-white shadow-soft">
          SR
        </span>
        {!collapsed && <span className="truncate font-editorial text-base font-semibold text-ink">STUDY ROOM</span>}
      </div>

      <nav aria-label="桌面端主导航" className="flex-1 space-y-1 overflow-y-auto p-3">
        {primaryNavItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `press flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                isActive ? 'bg-sage font-medium text-accent-deep' : 'text-muted hover:bg-sage hover:text-ink'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={toggleDesktopNav}
        aria-label={collapsed ? '展开导航' : '收起导航'}
        className="press m-3 flex items-center justify-center gap-2 rounded-full border border-line px-3 py-2 text-sm text-ink hover:border-accent hover:bg-sage"
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        {!collapsed && <span>收起导航</span>}
      </button>
    </aside>
  )
}
