import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LoadingFallback } from '@/components/common'

// 所有页面按需加载；后续新增页面只需在此追加 lazy 声明与 Route。
const HomePage = lazy(() => import('@/features/home/HomePage').then((module) => ({ default: module.HomePage })))
const ExplorePage = lazy(() => import('@/features/explore/ExplorePage').then((module) => ({ default: module.ExplorePage })))
const SceneDetailPage = lazy(() =>
  import('@/features/scenes/SceneDetailPage').then((module) => ({ default: module.SceneDetailPage })),
)
const PrivateRoomPage = lazy(() =>
  import('@/features/study-room/PrivateRoomPage').then((module) => ({ default: module.PrivateRoomPage })),
)
const ImmersiveRoomPage = lazy(() =>
  import('@/features/study-room/ImmersiveRoomPage').then((module) => ({ default: module.ImmersiveRoomPage })),
)
const TasksPage = lazy(() => import('@/features/tasks/TasksPage').then((module) => ({ default: module.TasksPage })))
const HistoryPage = lazy(() =>
  import('@/features/statistics/HistoryPage').then((module) => ({ default: module.HistoryPage })),
)
const StatisticsPage = lazy(() =>
  import('@/features/statistics/StatisticsPage').then((module) => ({ default: module.StatisticsPage })),
)
const CompanionsPage = lazy(() =>
  import('@/features/companions/CompanionsPage').then((module) => ({ default: module.CompanionsPage })),
)
const GuardPage = lazy(() => import('@/features/guard/GuardPage').then((module) => ({ default: module.GuardPage })))
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage').then((module) => ({ default: module.ProfilePage })))
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((module) => ({ default: module.LoginPage })))
const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })),
)
const AuthCallbackPage = lazy(() =>
  import('@/features/auth/pages/AuthCallbackPage').then((module) => ({ default: module.AuthCallbackPage })),
)
const SettingsPage = lazy(() =>
  import('@/features/profile/SettingsPage').then((module) => ({ default: module.SettingsPage })),
)
const NotFoundPage = lazy(() => import('./NotFoundPage').then((module) => ({ default: module.NotFoundPage })))

export function AppRouter() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/scene/:sceneId" element={<SceneDetailPage />} />
        <Route path="/room/private" element={<PrivateRoomPage />} />
        <Route path="/room/:roomId" element={<ImmersiveRoomPage />} />
        <Route path="/study/tasks" element={<TasksPage />} />
        <Route path="/study/history" element={<HistoryPage />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/companions" element={<CompanionsPage />} />
        <Route path="/guard" element={<GuardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
