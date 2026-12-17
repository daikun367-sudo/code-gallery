import { Copy, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useFeedback } from '../../components/Feedback'
import { Empty, ErrorBox, Field, Loading } from '../../components/ui'
import { createInvite, deleteInvite, listInvites } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useLoad } from '../../lib/hooks'
import type { Invite, Role } from '../../lib/types'

const DAYS = [1, 7, 14, 30]

export function InvitesTab() {
  const { notify, notifyError, confirm } = useFeedback()
  const { data: invites, error, reload, setData } = useLoad(listInvites, [])
  const [label, setLabel] = useState('')
  const [role, setRole] = useState<Role>('student')
  const [uses, setUses] = useState('1')
  const [days, setDays] = useState(7)
  const [busy, setBusy] = useState(false)

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text)
      notify(message)
    } catch (cause) {
      notifyError(cause)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      const invite = await createInvite({
        label: label.trim(),
        role,
        max_uses: Number(uses),
        expires_at: new Date(Date.now() + days * 86400000).toISOString(),
      })
      setData((items) => [invite, ...(items ?? [])])
      setLabel('')
      notify('招待コードを作りました')
    } catch (cause) {
      notifyError(cause)
    }
    setBusy(false)
  }

  async function remove(invite: Invite) {
    const yes = await confirm({
      title: '招待コードを削除しますか？',
      message: `${invite.code} は使えなくなります。登録ずみの人には影響しません。`,
      action: '削除する',
      danger: true,
    })
    if (!yes) return
    try {
      await deleteInvite(invite.id)
      setData((items) => items?.filter((item) => item.id !== invite.id))
      notify('招待コードを削除しました')
    } catch (cause) {
      notifyError(cause)
    }
  }

  return (
    <>
      <form onSubmit={submit} className="panel mb-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-start">
        <Field label="名前メモ" hint="先生だけに見えます。1人に1コードずつ作ると、だれの作品かわかります。">
          {(ids) => (
            <input {...ids} className="field" maxLength={50} placeholder="例：土曜クラス 田中さん" value={label} onChange={(event) => setLabel(event.target.value)} />
          )}
        </Field>
        <Field label="権限">
          {(ids) => (
            <select {...ids} className="field" value={role} onChange={(event) => setRole(event.target.value as Role)}>
              <option value="student">生徒</option>
              <option value="teacher">先生</option>
            </select>
          )}
        </Field>
        <Field label="使える人数">
          {(ids) => (
            <input {...ids} type="number" min={1} max={100} required className="field" value={uses} onChange={(event) => setUses(event.target.value)} />
          )}
        </Field>
        <Field label="期限">
          {(ids) => (
            <select {...ids} className="field" value={days} onChange={(event) => setDays(Number(event.target.value))}>
              {DAYS.map((value) => (
                <option key={value} value={value}>
                  {value}日間
                </option>
              ))}
            </select>
          )}
        </Field>
        <button type="submit" className="btn-primary min-h-12 lg:mt-8" disabled={busy}>
          コードを作る
        </button>
      </form>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!error && !invites && <Loading />}
      {invites?.length === 0 && <Empty title="招待コードはまだありません" />}
      <ul className="space-y-3">
        {invites?.map((invite) => {
          const expired = new Date(invite.expires_at) <= new Date()
          const used = invite.used_count >= invite.max_uses
          const link = `${location.origin}${location.pathname}#/signup?code=${invite.code}`
          return (
            <li key={invite.id} className="panel flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
              <span className={`font-mono text-xl font-bold tracking-wider ${expired || used ? 'text-sub line-through' : ''}`}>
                {invite.code}
              </span>
              <span className="min-w-0 flex-1 basis-60 text-sm">
                {invite.label && <span className="block font-bold">{invite.label}</span>}
                <span className="block text-sub">
                  {invite.role === 'teacher' ? '先生' : '生徒'}用・{invite.used_count}/{invite.max_uses}人
                  {used ? '・使用ずみ' : expired ? '・期限切れ' : `・${formatDateTime(invite.expires_at)}まで`}
                </span>
              </span>
              {!expired && !used && (
                <button type="button" className="btn-plain" onClick={() => copy(link, '招待リンクをコピーしました')}>
                  <Copy size={18} aria-hidden />
                  リンクをコピー
                </button>
              )}
              <button
                type="button"
                className="btn-plain px-3 hover:border-pink hover:text-pink"
                aria-label={`${invite.code}を削除`}
                onClick={() => remove(invite)}
              >
                <Trash2 size={18} aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
