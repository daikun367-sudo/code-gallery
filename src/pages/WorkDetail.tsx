import { ExternalLink, Eye, EyeOff, Flag, Heart, Pencil, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useFeedback } from '../components/Feedback'
import { ReportDialog, type ReportTarget } from '../components/ReportDialog'
import { AuthorLink, CategoryTag, ErrorBox, Loading, MoreButton } from '../components/ui'
import { WorkPicture } from '../components/WorkCard'
import { addComment, deleteComment, deleteWork, getWork, hasLiked, listComments, setLiked, setWorkHidden } from '../lib/api'
import { useMe } from '../lib/auth'
import { COMMENT_MAX } from '../lib/constants'
import { formatDateTime, formatRelative, parseSafeUrl } from '../lib/format'
import { useLoad, usePages, useTitle } from '../lib/hooks'
import { useSignedImages } from '../lib/signedImages'
import type { Comment } from '../lib/types'
import { NotFound } from './NotFound'

function Comments({ workId, count, onReport }: { workId: string; count: number; onReport: (target: ReportTarget) => void }) {
  const me = useMe()
  const { notify, notifyError, confirm } = useFeedback()
  const pages = usePages((offset) => listComments(workId, offset), [workId])
  const [total, setTotal] = useState(count)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!body.trim()) return
    setBusy(true)
    try {
      const comment = await addComment(workId, body.trim())
      pages.setItems((items) => [comment, ...(items ?? [])])
      setTotal((value) => value + 1)
      setBody('')
    } catch (error) {
      notifyError(error)
    }
    setBusy(false)
  }

  async function remove(comment: Comment) {
    const yes = await confirm({ title: 'コメントを削除しますか？', message: '削除したコメントは元にもどせません。', action: '削除する', danger: true })
    if (!yes) return
    try {
      await deleteComment(comment.id)
      pages.setItems((items) => items?.filter((item) => item.id !== comment.id))
      setTotal((value) => value - 1)
      notify('コメントを削除しました')
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <section className="mt-8">
      <h2 className="mb-4 text-xl">コメント（{total}）</h2>
      <form onSubmit={submit} className="panel p-4">
        <textarea
          className="field"
          rows={3}
          aria-label="コメント"
          placeholder="よかったところや感想を書く"
          maxLength={COMMENT_MAX}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-sm text-sub tabular-nums">
            {body.length}/{COMMENT_MAX}
          </span>
          <button type="submit" className="btn-primary" disabled={busy || !body.trim()}>
            コメントする
          </button>
        </div>
      </form>
      <div className="mt-4">
        {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
        {!pages.error && !pages.items && <Loading />}
        <ul className="space-y-3">
          {pages.items?.map((comment) => (
            <li key={comment.id} className="panel p-4">
              <div className="flex items-center gap-2">
                <AuthorLink author={comment.author} />
                <span className="ml-auto shrink-0 text-sm text-sub">{formatRelative(comment.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap">{comment.body}</p>
              <div className="-mb-2 flex justify-end gap-1 text-sm">
                {comment.author.id !== me.id && (
                  <button
                    type="button"
                    className="flex min-h-11 items-center gap-1 rounded-lg px-2 font-bold text-sub hover:text-pink"
                    onClick={() => onReport({ comment_id: comment.id })}
                  >
                    <Flag size={16} aria-hidden />
                    通報
                  </button>
                )}
                {(comment.author.id === me.id || me.role === 'teacher') && (
                  <button
                    type="button"
                    className="flex min-h-11 items-center gap-1 rounded-lg px-2 font-bold text-sub hover:text-pink"
                    onClick={() => remove(comment)}
                  >
                    <Trash2 size={16} aria-hidden />
                    削除
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        <MoreButton show={pages.hasMore} busy={pages.loadingMore} onClick={pages.loadMore} />
      </div>
    </section>
  )
}

export function WorkDetail() {
  const id = useParams().id!
  const me = useMe()
  const navigate = useNavigate()
  const { notify, notifyError, confirm } = useFeedback()
  const [report, setReport] = useState<ReportTarget | null>(null)
  const [liking, setLiking] = useState(false)
  const { data, error, reload, setData } = useLoad(async () => {
    const [work, liked] = await Promise.all([getWork(id), hasLiked(id, me.id)])
    return { work, liked }
  }, [id, me.id])
  const work = data?.work
  const srcOf = useSignedImages([work?.image_path])
  useTitle(work?.title)

  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return <Loading />
  if (!work) return <NotFound title="作品が見つかりません" />

  const { liked } = data
  const mine = work.author.id === me.id
  const teacher = me.role === 'teacher'
  const link = parseSafeUrl(work.url)

  async function toggleLike() {
    setLiking(true)
    const next = !liked
    try {
      await setLiked(id, me.id, next)
      setData((value) =>
        value?.work ? { liked: next, work: { ...value.work, like_count: value.work.like_count + (next ? 1 : -1) } } : value,
      )
    } catch (cause) {
      notifyError(cause)
    }
    setLiking(false)
  }

  async function remove() {
    const yes = await confirm({
      title: 'この作品を削除しますか？',
      message: '写真、いいね、コメントもすべて消えます。元にはもどせません。',
      action: '削除する',
      danger: true,
    })
    if (!yes) return
    try {
      await deleteWork(work!)
      notify('作品を削除しました')
      navigate('/', { replace: true })
    } catch (cause) {
      notifyError(cause)
    }
  }

  async function toggleHidden() {
    const hidden = !work!.is_hidden
    try {
      await setWorkHidden(id, hidden)
      setData((value) => (value?.work ? { ...value, work: { ...value.work, is_hidden: hidden } } : value))
      notify(hidden ? '作品を非表示にしました' : '作品を表示しました')
    } catch (cause) {
      notifyError(cause)
    }
  }

  return (
    <article className="mx-auto max-w-4xl">
      {work.is_hidden && (
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-ink px-4 py-3 font-bold text-white">
          <EyeOff size={20} className="shrink-0" aria-hidden />
          先生がこの作品を非表示にしています。作者と先生だけが見られます。
        </p>
      )}
      <div className="panel overflow-hidden">
        <div className={work.image_path ? 'aspect-[4/3] max-h-[min(65vh,36rem)] w-full bg-ink' : 'h-56'}>
          <WorkPicture category={work.category} path={work.image_path} src={srcOf(work.image_path)} alt={`${work.title}の写真`} eager contain />
        </div>
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryTag category={work.category} />
            {work.tools.map((tool) => (
              <span key={tool} className="tag bg-wall text-sub">
                {tool}
              </span>
            ))}
          </div>
          <h1 className="mt-3 text-3xl">{work.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <AuthorLink author={work.author} size={36} />
            <time dateTime={work.created_at} className="text-sm text-sub">
              {formatDateTime(work.created_at)}
            </time>
          </div>
          <p className="mt-6 text-[1.05rem] whitespace-pre-wrap">{work.description}</p>
          {link && (
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-6 flex items-center gap-3 rounded-xl border-2 border-blue px-4 py-3 text-blue hover:bg-blue-soft"
            >
              <ExternalLink className="shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block font-bold">作品のページを開く</span>
                <span className="block text-sm text-sub">{link.hostname}（外部サイト）</span>
              </span>
            </a>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <button
              type="button"
              aria-pressed={liked}
              disabled={liking}
              onClick={toggleLike}
              className={`btn border-2 text-lg ${liked ? 'border-pink bg-pink text-white' : 'border-pink bg-white text-pink hover:bg-pink-soft'}`}
            >
              <Heart size={22} fill={liked ? 'currentColor' : 'none'} aria-hidden />
              いいね
              <span className="tabular-nums">{work.like_count}</span>
            </button>
            <div className="ml-auto flex flex-wrap gap-2">
              {mine && (
                <Link to={`/works/${id}/edit`} className="btn-plain">
                  <Pencil size={18} aria-hidden />
                  編集
                </Link>
              )}
              {teacher && (
                <button type="button" className="btn-plain" onClick={toggleHidden}>
                  {work.is_hidden ? <Eye size={18} aria-hidden /> : <EyeOff size={18} aria-hidden />}
                  {work.is_hidden ? '表示する' : '非表示にする'}
                </button>
              )}
              {(mine || teacher) && (
                <button type="button" className="btn-plain hover:border-pink hover:text-pink" onClick={remove}>
                  <Trash2 size={18} aria-hidden />
                  削除
                </button>
              )}
              {!mine && (
                <button type="button" className="btn-plain" onClick={() => setReport({ work_id: id })}>
                  <Flag size={18} aria-hidden />
                  通報
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <Comments key={id} workId={id} count={work.comment_count} onReport={setReport} />
      {report && <ReportDialog target={report} onClose={() => setReport(null)} />}
    </article>
  )
}
