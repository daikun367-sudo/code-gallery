import { Link } from 'react-router'
import { useFeedback } from '../../components/Feedback'
import { AuthorLink, Empty, ErrorBox, Loading, MoreButton } from '../../components/ui'
import { deleteComment, listAllComments } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { usePages } from '../../lib/hooks'
import type { AdminComment } from '../../lib/types'

export function CommentsTab() {
  const { notify, notifyError, confirm } = useFeedback()
  const pages = usePages(listAllComments, [])

  async function remove(comment: AdminComment) {
    const yes = await confirm({ title: 'コメントを削除しますか？', message: comment.body, action: '削除する', danger: true })
    if (!yes) return
    try {
      await deleteComment(comment.id)
      pages.setItems((items) => items?.filter((item) => item.id !== comment.id))
      notify('コメントを削除しました')
    } catch (cause) {
      notifyError(cause)
    }
  }

  return (
    <>
      {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
      {!pages.error && !pages.items && <Loading />}
      {pages.items?.length === 0 && <Empty title="コメントはありません" />}
      <ul className="space-y-3">
        {pages.items?.map((comment) => (
          <li key={comment.id} className="panel flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1 basis-60">
              <div className="flex flex-wrap items-center gap-x-3 text-sm">
                <AuthorLink author={comment.author} size={22} />
                <span className="text-sub">{formatDateTime(comment.created_at)}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap">{comment.body}</p>
              {comment.work && (
                <Link to={`/works/${comment.work.id}`} className="text-sm font-bold text-blue hover:underline">
                  作品：{comment.work.title}
                </Link>
              )}
            </div>
            <button type="button" className="btn-plain hover:border-pink hover:text-pink" onClick={() => remove(comment)}>
              削除
            </button>
          </li>
        ))}
      </ul>
      <MoreButton show={pages.hasMore} busy={pages.loadingMore} onClick={pages.loadMore} />
    </>
  )
}
