import { Settings as SettingsIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Avatar, Empty, ErrorBox, Loading, MoreButton, NoteTag, TeacherBadge } from '../components/ui'
import { WorkGrid } from '../components/WorkCard'
import { getProfile, listWorks } from '../lib/api'
import { useMe } from '../lib/auth'
import { useLoad, usePages, useTitle } from '../lib/hooks'
import { NotFound } from './NotFound'

export function UserPage() {
  const id = useParams().id!
  const me = useMe()
  const mine = me.id === id
  const user = useLoad(() => getProfile(id), [id])
  const works = usePages((offset) => listWorks({ sort: 'new', authorId: id, offset }), [id])
  useTitle(user.data?.nickname)

  if (user.error) return <ErrorBox message={user.error} onRetry={user.reload} />
  if (user.data === undefined) return <Loading />
  if (!user.data) return <NotFound title="ユーザーが見つかりません" />

  return (
    <>
      <div className="panel flex flex-wrap items-center gap-4 p-5">
        <Avatar name={user.data.nickname} size={72} />
        <div className="min-w-0 flex-1 basis-56">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl">
            {user.data.nickname}
            {user.data.role === 'teacher' && <TeacherBadge />}
            <NoteTag userId={id} />
          </h1>
          {user.data.bio && <p className="mt-1 whitespace-pre-wrap">{user.data.bio}</p>}
        </div>
        {mine && (
          <Link to="/settings" className="btn-plain">
            <SettingsIcon size={20} aria-hidden />
            設定
          </Link>
        )}
      </div>
      <h2 className="mt-8 mb-4 text-xl">投稿した作品</h2>
      {works.error && <ErrorBox message={works.error} onRetry={works.reload} />}
      {!works.error && !works.items && <Loading />}
      {works.items &&
        (works.items.length ? (
          <WorkGrid works={works.items} />
        ) : (
          <Empty title="まだ作品がありません">
            {mine && (
              <Link to="/new" className="btn-primary">
                作品を投稿する
              </Link>
            )}
          </Empty>
        ))}
      <MoreButton show={works.hasMore} busy={works.loadingMore} onClick={works.loadMore} />
    </>
  )
}
