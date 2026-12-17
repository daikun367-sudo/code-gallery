import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useFeedback } from '../../components/Feedback'
import { AuthorLink, Empty, ErrorBox, Loading, MoreButton } from '../../components/ui'
import { WorkPicture } from '../../components/WorkCard'
import { deleteWork, listWorks, setWorkHidden } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { usePages } from '../../lib/hooks'
import { useSignedImages } from '../../lib/signedImages'
import type { WorkSummary } from '../../lib/types'

export function WorksTab() {
  const { notify, notifyError, confirm } = useFeedback()
  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const pages = usePages((offset) => listWorks({ sort: 'new', keyword, offset }), [keyword])
  const srcOf = useSignedImages(pages.items?.map((work) => work.image_path) ?? [])

  async function toggle(work: WorkSummary) {
    try {
      await setWorkHidden(work.id, !work.is_hidden)
      pages.setItems((items) => items?.map((item) => (item.id === work.id ? { ...item, is_hidden: !work.is_hidden } : item)))
      notify(work.is_hidden ? '作品を表示しました' : '作品を非表示にしました')
    } catch (cause) {
      notifyError(cause)
    }
  }

  async function remove(work: WorkSummary) {
    const yes = await confirm({
      title: `「${work.title}」を削除しますか？`,
      message: '写真、いいね、コメントもすべて消えます。元にはもどせません。',
      action: '削除する',
      danger: true,
    })
    if (!yes) return
    try {
      await deleteWork(work)
      pages.setItems((items) => items?.filter((item) => item.id !== work.id))
      notify('作品を削除しました')
    } catch (cause) {
      notifyError(cause)
    }
  }

  return (
    <>
      <form
        role="search"
        className="mb-5 flex gap-2"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          setKeyword(text.trim())
        }}
      >
        <input className="field" aria-label="キーワード" placeholder="作品名や説明" value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" className="btn-primary">
          <Search size={20} aria-hidden />
          検索
        </button>
      </form>
      {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
      {!pages.error && !pages.items && <Loading />}
      {pages.items?.length === 0 && <Empty title="作品はありません" />}
      <ul className="space-y-3">
        {pages.items?.map((work) => (
          <li key={work.id} className="panel flex flex-wrap items-center gap-4 p-3">
            <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg [&_svg]:size-10">
              <WorkPicture category={work.category} path={work.image_path} src={srcOf(work.image_path)} />
            </div>
            <div className="min-w-0 flex-1 basis-44">
              <Link to={`/works/${work.id}`} className="font-bold hover:text-blue hover:underline">
                {work.title}
              </Link>
              <div className="flex flex-wrap items-center gap-x-3 text-sm">
                <AuthorLink author={work.author} size={22} />
                <span className="text-sub">{formatDateTime(work.created_at)}</span>
                {work.is_hidden && <span className="font-bold text-pink">非表示</span>}
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-plain" onClick={() => toggle(work)}>
                {work.is_hidden ? '表示する' : '非表示にする'}
              </button>
              <button type="button" className="btn-plain hover:border-pink hover:text-pink" onClick={() => remove(work)}>
                削除
              </button>
            </div>
          </li>
        ))}
      </ul>
      <MoreButton show={pages.hasMore} busy={pages.loadingMore} onClick={pages.loadMore} />
    </>
  )
}
