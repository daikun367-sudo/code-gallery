import { LoaderCircle, Lock } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { CATEGORIES } from '../lib/constants'
import { useNotes } from '../lib/notes'
import type { Author, Category } from '../lib/types'

export function Loading({ label = '読みこみ中' }: { label?: string }) {
  return (
    <p className="flex items-center justify-center gap-2 py-16 text-sub" role="status">
      <LoaderCircle className="animate-spin" size={20} />
      {label}
    </p>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="panel flex flex-col items-center gap-4 px-4 py-10 text-center" role="alert">
      <p className="font-bold">{message}</p>
      {onRetry && (
        <button type="button" className="btn-plain" onClick={onRetry}>
          もう一度読みこむ
        </button>
      )}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-dashed border-line px-4 py-12 text-center">
      <p className="font-round text-lg font-extrabold">{title}</p>
      {children}
    </div>
  )
}

export function FormError({ message }: { message: string | null }) {
  return message ? (
    <p className="rounded-xl bg-pink-soft px-4 py-3 font-bold text-pink" role="alert">
      {message}
    </p>
  ) : null
}

export function Field({
  label,
  required,
  hint,
  count,
  max,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  count?: number
  max?: number
  children: (ids: { id: string; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div>
      <div className="mb-1 flex items-end justify-between gap-3">
        <label htmlFor={id} className="font-bold">
          {label}
          {required && <span className="ml-2 rounded bg-pink-soft px-1.5 py-0.5 text-xs text-pink">必須</span>}
        </label>
        {max !== undefined && count !== undefined && (
          <span className={`text-sm tabular-nums ${count > max ? 'font-bold text-pink' : 'text-sub'}`}>
            {count}/{max}
          </span>
        )}
      </div>
      {children({ id, 'aria-describedby': hintId })}
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-sub">
          {hint}
        </p>
      )}
    </div>
  )
}

export function CategoryTag({ category }: { category: Category }) {
  const { label, icon: Icon, color, soft } = CATEGORIES[category]
  return (
    <span className="tag" style={{ color, backgroundColor: soft }}>
      <Icon size={15} aria-hidden />
      {label}
    </span>
  )
}

export function RoleBadge({ user }: { user: Pick<Author, 'role' | 'is_creator'> }) {
  if (user.is_creator) return <span className="tag shrink-0 bg-ink px-1.5 py-0 text-xs text-white">製作者</span>
  if (user.role === 'teacher') return <span className="tag shrink-0 bg-sun px-1.5 py-0 text-xs text-ink">先生</span>
  return null
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const hue = [...name].reduce((sum, char) => (sum * 31 + char.codePointAt(0)!) % 360, 7)
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-round font-extrabold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.45, backgroundColor: `hsl(${hue} 75% 84%)` }}
    >
      {[...name.trim()][0]}
    </span>
  )
}

export function NoteTag({ userId }: { userId: string }) {
  const note = useNotes().notes[userId]
  return note ? (
    <span className="tag min-w-0 bg-amber-soft text-amber" title="先生だけに見えます">
      <Lock size={13} className="shrink-0" aria-label="先生だけに見える名前メモ" />
      <span className="truncate">{note}</span>
    </span>
  ) : null
}

export function AuthorLink({ author, size = 28, note = true }: { author: Author; size?: number; note?: boolean }) {
  const link = (
    <Link
      to={`/users/${author.id}`}
      className="relative z-10 inline-flex min-w-0 items-center gap-2 font-bold hover:text-blue hover:underline"
    >
      <Avatar name={author.nickname} size={size} />
      <span className="truncate">{author.nickname}</span>
      <RoleBadge user={author} />
    </Link>
  )
  if (!note) return link
  return (
    <span className="inline-flex max-w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {link}
      <NoteTag userId={author.id} />
    </span>
  )
}

export function MoreButton({ show, busy, onClick }: { show: boolean; busy: boolean; onClick: () => void }) {
  return show ? (
    <div className="mt-8 text-center">
      <button type="button" className="btn-plain min-w-48" disabled={busy} onClick={onClick}>
        {busy ? '読みこみ中' : 'もっと見る'}
      </button>
    </div>
  ) : null
}
