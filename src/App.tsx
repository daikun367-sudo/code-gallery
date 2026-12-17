import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ErrorBox, Loading } from './components/ui'
import { useAuth } from './lib/auth'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { News } from './pages/News'
import { NotFound } from './pages/NotFound'
import { Settings } from './pages/Settings'
import { Signup } from './pages/Signup'
import { UserPage } from './pages/UserPage'
import { Waiting } from './pages/Waiting'
import { WorkDetail } from './pages/WorkDetail'
import { EditWork, NewWork } from './pages/WorkEditor'
import { Works } from './pages/Works'

const Admin = lazy(() => import('./pages/admin/Admin'))

export function App() {
  const { state, profile, reload } = useAuth()

  if (state === 'loading') return <Loading />
  if (state === 'error') {
    return (
      <main className="mx-auto max-w-lg px-4 py-20">
        <ErrorBox message="サーバーにつながりませんでした。少し待ってからもう一度お試しください。" onRetry={reload} />
      </main>
    )
  }
  if (state === 'signedOut') {
    return (
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )
  }
  if (profile!.status !== 'approved') return <Waiting />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="works" element={<Works />} />
        <Route path="works/:id" element={<WorkDetail />} />
        <Route path="works/:id/edit" element={<EditWork />} />
        <Route path="new" element={<NewWork />} />
        <Route path="news" element={<News />} />
        <Route path="users/:id" element={<UserPage />} />
        <Route path="settings" element={<Settings />} />
        <Route path="signup" element={<Navigate to="/" replace />} />
        {profile!.role === 'teacher' && (
          <Route
            path="admin/:tab?"
            element={
              <Suspense fallback={<Loading />}>
                <Admin />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
