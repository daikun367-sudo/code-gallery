import { NavLink, useParams } from 'react-router'
import { getUsage } from '../../lib/api'
import { useLoad, useTitle } from '../../lib/hooks'
import { NotFound } from '../NotFound'
import { AnnouncementsTab } from './AnnouncementsTab'
import { CommentsTab } from './CommentsTab'
import { InvitesTab } from './InvitesTab'
import { ReportsTab } from './ReportsTab'
import { UsageTab } from './UsageTab'
import { UsersTab } from './UsersTab'
import { WorksTab } from './WorksTab'

const TABS = [
  { key: 'users', label: 'ユーザー', view: UsersTab },
  { key: 'invites', label: '招待', view: InvitesTab },
  { key: 'works', label: '投稿', view: WorksTab },
  { key: 'comments', label: 'コメント', view: CommentsTab },
  { key: 'reports', label: '通報', view: ReportsTab },
  { key: 'news', label: 'お知らせ', view: AnnouncementsTab },
  { key: 'usage', label: '使用容量', view: UsageTab },
]

export default function Admin() {
  useTitle('先生用の管理画面')
  const key = useParams().tab ?? 'users'
  const tab = TABS.find((item) => item.key === key)
  const { data: usage, reload } = useLoad(getUsage, [])
  if (!tab) return <NotFound />
  const badges: Record<string, number | undefined> = { users: usage?.pending_users, reports: usage?.open_reports }

  return (
    <>
      <h1 className="mb-4 text-2xl">先生用の管理画面</h1>
      <nav className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0" aria-label="管理メニュー">
        {TABS.map(({ key: to, label }) => (
          <NavLink
            key={to}
            to={`/admin/${to}`}
            aria-current={to === key ? 'page' : undefined}
            className={`flex min-h-12 items-center gap-1.5 border-b-4 px-3 font-bold whitespace-nowrap ${to === key ? 'border-blue text-blue' : 'border-transparent text-sub hover:text-ink'}`}
          >
            {label}
            {Boolean(badges[to]) && (
              <span className="rounded-full bg-pink px-2 text-sm text-white tabular-nums">{badges[to]}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <tab.view onChange={reload} />
    </>
  )
}
