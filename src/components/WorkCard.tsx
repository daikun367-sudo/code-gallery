import { EyeOff, Heart, MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import { CATEGORIES } from '../lib/constants'
import { formatRelative } from '../lib/format'
import { useSignedImages } from '../lib/signedImages'
import type { Category, WorkSummary } from '../lib/types'
import { AuthorLink, CategoryTag } from './ui'

export function WorkPicture({
  category,
  path,
  src,
  alt = '',
  eager = false,
  contain = false,
}: {
  category: Category
  path: string | null
  src: string | undefined
  alt?: string
  eager?: boolean
  contain?: boolean
}) {
  const { icon: Icon, color, soft } = CATEGORIES[category]
  if (path && src) {
    return (
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={`h-full w-full ${contain ? 'object-contain' : 'object-cover'}`}
      />
    )
  }
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ backgroundColor: soft, color }}>
      {!path && <Icon size={72} strokeWidth={1.5} aria-hidden />}
    </div>
  )
}

function WorkCard({ work, src }: { work: WorkSummary; src: string | undefined }) {
  return (
    <li className="panel group relative flex flex-col overflow-hidden transition-shadow hover:shadow-[0_10px_28px_rgb(28_39_69/0.14)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-line">
        <WorkPicture category={work.category} path={work.image_path} src={src} />
        {work.is_hidden && (
          <span className="tag absolute top-2 left-2 bg-ink text-white">
            <EyeOff size={15} aria-hidden />
            非表示
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="line-clamp-2 text-lg">
          <Link to={`/works/${work.id}`} className="group-hover:text-blue after:absolute after:inset-0">
            {work.title}
          </Link>
        </h3>
        <div>
          <CategoryTag category={work.category} />
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1 text-sm">
          <span className="max-w-full min-w-0">
            <AuthorLink author={work.author} size={24} note={false} />
          </span>
          <span className="flex items-center gap-3 text-sub tabular-nums">
            <span className="flex items-center gap-1">
              <Heart size={16} aria-label="いいね" />
              {work.like_count}
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle size={16} aria-label="コメント" />
              {work.comment_count}
            </span>
          </span>
        </div>
        <p className="text-sm text-sub">{formatRelative(work.created_at)}</p>
      </div>
    </li>
  )
}

export function WorkGrid({ works }: { works: WorkSummary[] }) {
  const srcOf = useSignedImages(works.map((work) => work.image_path))
  return (
    <ul className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {works.map((work) => (
        <WorkCard key={work.id} work={work} src={srcOf(work.image_path)} />
      ))}
    </ul>
  )
}
