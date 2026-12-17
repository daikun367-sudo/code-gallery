import { House, Megaphone, Plus, Search, ShieldCheck, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useMe } from '../lib/auth'
import { SITE_NAME } from '../lib/constants'
import { Avatar } from './ui'

const LINKS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'ホーム', icon: House },
  { to: '/works', label: 'さがす', icon: Search },
  { to: '/news', label: 'お知らせ', icon: Megaphone },
]

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-round text-xl font-extrabold whitespace-nowrap">
      <img src="./favicon.svg" alt="" width={34} height={34} />
      {SITE_NAME}
    </span>
  )
}

export function Layout() {
  const me = useMe()
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center text-xs font-bold ${isActive ? 'text-blue' : 'text-sub'}`
  const [home, search, news] = LINKS

  return (
    <div className="min-h-dvh pb-24 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link to="/" className="mr-auto rounded-lg md:mr-4">
            <Logo />
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="メニュー">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold whitespace-nowrap ${isActive ? 'bg-blue-soft text-blue' : 'hover:text-blue'}`
                }
              >
                <Icon size={20} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
          {me.role === 'teacher' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-bold whitespace-nowrap ${isActive ? 'bg-sun' : 'hover:bg-amber-soft'}`
              }
            >
              <ShieldCheck size={20} aria-hidden />
              管理
            </NavLink>
          )}
          <Link to="/new" className="btn-primary hidden md:inline-flex">
            <Plus size={20} aria-hidden />
            作品を投稿
          </Link>
          <Link to={`/users/${me.id}`} className="ml-1 hidden rounded-full md:block" aria-label="マイページ">
            <Avatar name={me.nickname} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-8">
        <Outlet />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="メニュー"
      >
        {[home, search].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={tab}>
            <Icon size={24} aria-hidden />
            {label}
          </NavLink>
        ))}
        <NavLink to="/new" className="flex flex-1 flex-col items-center justify-center text-xs font-bold text-blue">
          <span className="flex h-8 w-12 items-center justify-center rounded-xl bg-blue text-white">
            <Plus size={24} aria-hidden />
          </span>
          投稿
        </NavLink>
        <NavLink to={news.to} className={tab}>
          <news.icon size={24} aria-hidden />
          {news.label}
        </NavLink>
        <NavLink to={`/users/${me.id}`} className={tab}>
          <Avatar name={me.nickname} size={24} />
          マイページ
        </NavLink>
      </nav>
    </div>
  )
}
