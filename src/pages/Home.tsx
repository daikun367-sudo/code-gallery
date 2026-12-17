import { ChevronRight, Megaphone } from 'lucide-react'
import { Link } from 'react-router'
import { Empty, ErrorBox, Loading } from '../components/ui'
import { WorkGrid } from '../components/WorkCard'
import { getLatestAnnouncement, listWorks } from '../lib/api'
import { formatDate } from '../lib/format'
import { useLoad, useTitle } from '../lib/hooks'
import type { WorkSummary } from '../lib/types'

function Section({ title, to, works }: { title: string; to: string; works: WorkSummary[] }) {
  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-2xl">{title}</h2>
        <Link to={to} className="flex min-h-11 items-center font-bold text-blue hover:underline">
          すべて見る
          <ChevronRight size={20} aria-hidden />
        </Link>
      </div>
      <WorkGrid works={works} />
    </section>
  )
}

export function Home() {
  useTitle()
  const { data, error, reload } = useLoad(async () => {
    const [announcement, newest, popular] = await Promise.all([
      getLatestAnnouncement(),
      listWorks({ sort: 'new' }),
      listWorks({ sort: 'popular' }),
    ])
    return { announcement, newest: newest.items.slice(0, 8), popular: popular.items.filter((work) => work.like_count).slice(0, 4) }
  }, [])

  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return <Loading />

  return (
    <>
      <h1 className="sr-only">ホーム</h1>
      {data.announcement && (
        <Link to="/news" className="flex items-center gap-3 rounded-2xl bg-amber-soft px-4 py-3 hover:bg-[#ffe5b3]">
          <Megaphone className="shrink-0 text-amber" aria-hidden />
          <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
            <span className="block truncate font-bold">{data.announcement.title}</span>
            <span className="text-sm whitespace-nowrap text-amber">{formatDate(data.announcement.created_at)}</span>
          </span>
          <ChevronRight className="shrink-0 text-amber" aria-hidden />
        </Link>
      )}
      {data.popular.length > 0 && <Section title="人気の作品" to="/works?sort=popular" works={data.popular} />}
      {data.newest.length > 0 ? (
        <Section title="新着の作品" to="/works" works={data.newest} />
      ) : (
        <div className="mt-8">
          <Empty title="まだ作品がありません">
            <Link to="/new" className="btn-primary">
              最初の作品を投稿する
            </Link>
          </Empty>
        </div>
      )}
    </>
  )
}
