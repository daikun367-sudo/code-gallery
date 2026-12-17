import { Empty, ErrorBox, Loading, MoreButton } from '../components/ui'
import { listAnnouncements } from '../lib/api'
import { formatDate } from '../lib/format'
import { usePages, useTitle } from '../lib/hooks'

export function News() {
  useTitle('お知らせ')
  const pages = usePages(listAnnouncements, [])
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl">お知らせ</h1>
      {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
      {!pages.error && !pages.items && <Loading />}
      {pages.items?.length === 0 && <Empty title="お知らせはまだありません" />}
      <ul className="space-y-4">
        {pages.items?.map((item) => (
          <li key={item.id} className="panel p-5">
            <p className="text-sm text-sub">{formatDate(item.created_at)}</p>
            <h2 className="mt-1 text-xl">{item.title}</h2>
            <p className="mt-3 whitespace-pre-wrap">{item.body}</p>
          </li>
        ))}
      </ul>
      <MoreButton show={pages.hasMore} busy={pages.loadingMore} onClick={pages.loadMore} />
    </div>
  )
}
