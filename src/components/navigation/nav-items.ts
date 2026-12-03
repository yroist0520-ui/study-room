import { BarChart3, Compass, Home, ListChecks, Settings, ShieldCheck, UserRound, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const primaryNavItems: NavItem[] = [
  { to: '/', label: '首页', icon: Home },
  { to: '/explore', label: '场景探索', icon: Compass },
  { to: '/study/tasks', label: '学习任务', icon: ListChecks },
  { to: '/statistics', label: '学习统计', icon: BarChart3 },
  { to: '/companions', label: '陪伴人物', icon: UsersRound },
  { to: '/guard', label: '监督官', icon: ShieldCheck },
  { to: '/profile', label: '个人中心', icon: UserRound },
  { to: '/settings', label: '设置', icon: Settings },
]

/** 移动端底部导航只保留高频入口。 */
export const mobileNavItems: NavItem[] = [
  primaryNavItems[0]!,
  primaryNavItems[1]!,
  primaryNavItems[2]!,
  primaryNavItems[3]!,
  primaryNavItems[6]!,
]
