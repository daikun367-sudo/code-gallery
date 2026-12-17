import { useRef, useState, type FormEvent } from 'react'
import { useFeedback } from '../../components/Feedback'
import { Empty, ErrorBox, Field, Loading, MoreButton } from '../../components/ui'
import { deleteAnnouncement, listAnnouncements, saveAnnouncement } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { usePages } from '../../lib/hooks'
import type { Announcement } from '../../lib/types'

export function AnnouncementsTab() {
  const { notify, notifyError, confirm } = useFeedback()
  const pages = usePages(listAnnouncements, [])
  const form = useRef<HTMLFormElement>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)

  function edit(item: Announcement | null) {
    setEditing(item?.id ?? null)
    setTitle(item?.title ?? '')
    setBody(item?.body ?? '')
    if (item) form.current?.scrollIntoView({ block: 'center' })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() || !body.trim()) return
    setBusy(true)
    try {
      await saveAnnouncement(editing, { title: title.trim(), body: body.trim() })
      notify(editing ? 'お知らせを更新しました' : 'お知らせを投稿しました')
      edit(null)
      await pages.reload()
    } catch (cause) {
      notifyError(cause)
    }
    setBusy(false)
  }

  async function remove(item: Announcement) {
    const yes = await confirm({ title: 'お知らせを削除しますか？', message: item.title, action: '削除する', danger: true })
    if (!yes) return
    try {
      await deleteAnnouncement(item.id)
      if (editing === item.id) edit(null)
      pages.setItems((items) => items?.filter((other) => other.id !== item.id))
      notify('お知らせを削除しました')
    } catch (cause) {
      notifyError(cause)
    }
  }

  return (
    <>
      <form ref={form} onSubmit={submit} className="panel mb-6 space-y-4 p-5">
        <h2 className="text-xl">{editing ? 'お知らせを編集' : 'お知らせを書く'}</h2>
        <Field label="タイトル" count={title.length} max={60}>
          {(ids) => <input {...ids} className="field" maxLength={60} required value={title} onChange={(event) => setTitle(event.target.value)} />}
        </Field>
        <Field label="内容" count={body.length} max={2000}>
          {(ids) => (
            <textarea {...ids} className="field" rows={5} maxLength={2000} required value={body} onChange={(event) => setBody(event.target.value)} />
          )}
        </Field>
        <div className="flex justify-end gap-3">
          {editing && (
            <button type="button" className="btn-plain" onClick={() => edit(null)}>
              やめる
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={busy || !title.trim() || !body.trim()}>
            {editing ? '更新する' : '投稿する'}
          </button>
        </div>
      </form>
      {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
      {!pages.error && !pages.items && <Loading />}
      {pages.items?.length === 0 && <Empty title="お知らせはまだありません" />}
      <ul className="space-y-3">
        {pages.items?.map((item) => (
          <li key={item.id} className="panel flex flex-wrap items-center gap-4 p-4">
            <div className="min-w-0 flex-1 basis-60">
              <p className="text-sm text-sub">{formatDateTime(item.created_at)}</p>
              <p className="font-bold">{item.title}</p>
              <p className="line-clamp-2 text-sm whitespace-pre-wrap">{item.body}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-plain" onClick={() => edit(item)}>
                編集
              </button>
              <button type="button" className="btn-plain hover:border-pink hover:text-pink" onClick={() => remove(item)}>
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
