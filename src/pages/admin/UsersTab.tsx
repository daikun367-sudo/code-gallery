import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useFeedback } from '../../components/Feedback'
import { Modal } from '../../components/Modal'
import { Avatar, Empty, ErrorBox, Field, Loading, TeacherBadge } from '../../components/ui'
import { deleteUser, listUsers, resetPassword, setUserLabel, setUserRole, setUserStatus } from '../../lib/api'
import { useMe } from '../../lib/auth'
import { formatBytes, formatDate } from '../../lib/format'
import { useLoad } from '../../lib/hooks'
import { useNotes } from '../../lib/notes'
import type { AdminUser, Status } from '../../lib/types'

const STATUS: Record<Status, { label: string; style: string }> = {
  pending: { label: '承認待ち', style: 'bg-amber-soft text-amber' },
  approved: { label: '利用中', style: 'bg-green-soft text-green' },
  suspended: { label: '利用停止', style: 'bg-pink-soft text-pink' },
}

function createPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789'
  return [...crypto.getRandomValues(new Uint32Array(10))].map((value) => letters[value % letters.length]).join('')
}

export function UsersTab({ onChange }: { onChange: () => void }) {
  const me = useMe()
  const { notify, notifyError, confirm } = useFeedback()
  const { data: users, error, reload } = useLoad(listUsers, [])
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const [busy, setBusy] = useState(false)
  const { reload: reloadNotes } = useNotes()
  const [editing, setEditing] = useState<{ user: AdminUser; label: string } | null>(null)
  const [newPassword, setNewPassword] = useState<{ user: AdminUser; password: string } | null>(null)

  async function act(message: string, action: () => Promise<unknown>) {
    setBusy(true)
    try {
      await action()
      notify(message)
      await reload()
      onChange()
    } catch (cause) {
      notifyError(cause)
    }
    setBusy(false)
  }

  async function saveLabel(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    await act('名前メモを保存しました', async () => {
      await setUserLabel(editing.user.id, editing.label.trim())
      setEditing(null)
      await reloadNotes()
    })
  }

  async function suspend(user: AdminUser) {
    const yes = await confirm({
      title: `${user.nickname}さんを利用停止にしますか？`,
      message: '作品を見ることも投稿することもできなくなります。あとで再開できます。',
      action: '利用停止にする',
      danger: true,
    })
    if (yes) await act('利用停止にしました', () => setUserStatus(user.id, 'suspended'))
  }

  async function changeRole(user: AdminUser) {
    const role = user.role === 'student' ? 'teacher' : 'student'
    const yes = await confirm({
      title: `${user.nickname}さんを${role === 'teacher' ? '先生' : '生徒'}に変えますか？`,
      message:
        role === 'teacher' ? '管理画面のすべての機能を使えるようになります。' : '管理画面を使えなくなります。',
      action: '変える',
      danger: role === 'teacher',
    })
    if (yes) await act('権限を変えました', () => setUserRole(user.id, role))
  }

  async function reset(user: AdminUser) {
    const yes = await confirm({
      title: `${user.nickname}さんのパスワードを作りなおしますか？`,
      message: '今のパスワードは使えなくなります。',
      action: '作りなおす',
    })
    if (!yes) return
    const password = createPassword()
    await act('パスワードを作りなおしました', async () => {
      await resetPassword(user.id, password)
      setNewPassword({ user, password })
    })
  }

  async function remove(user: AdminUser) {
    const pending = user.status === 'pending'
    const yes = await confirm({
      title: pending ? `${user.nickname}さんの登録を断りますか？` : `${user.nickname}さんを削除しますか？`,
      message: pending
        ? 'アカウントを削除します。'
        : 'アカウント、作品、写真、コメントがすべて消えます。元にはもどせません。',
      action: pending ? '断る' : '削除する',
      danger: true,
    })
    if (yes) await act('アカウントを削除しました', () => deleteUser(user.id))
  }

  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!users) return <Loading />
  const shown = users.filter((user) => filter === 'all' || user.status === filter)

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="状態でしぼりこむ">
        {(['all', 'pending', 'approved', 'suspended'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`min-h-11 rounded-xl border-2 px-3 font-bold ${filter === key ? 'border-blue bg-blue-soft text-blue' : 'border-line bg-white'}`}
          >
            {key === 'all' ? 'すべて' : STATUS[key].label}（
            {key === 'all' ? users.length : users.filter((user) => user.status === key).length}）
          </button>
        ))}
      </div>
      {!shown.length && <Empty title="あてはまるユーザーはいません" />}
      <ul className="space-y-3">
        {shown.map((user) => (
          <li key={user.id} className="panel p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Avatar name={user.nickname} />
              <Link to={`/users/${user.id}`} className="font-round text-lg font-extrabold hover:text-blue hover:underline">
                {user.nickname}
              </Link>
              {user.role === 'teacher' && <TeacherBadge />}
              <span className={`tag ${STATUS[user.status].style}`}>{STATUS[user.status].label}</span>
            </div>
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm [&_dd]:inline [&_dt]:mr-1 [&_dt]:inline [&_dt]:text-sub">
              <div>
                <dt>ログインID</dt>
                <dd className="font-mono">{user.login_id}</dd>
              </div>
              <div>
                <dt>名前メモ</dt>
                <dd className="font-bold">{user.invite_label || 'なし'}</dd>
                <button
                  type="button"
                  className="ml-2 font-bold text-blue underline"
                  aria-label={`${user.nickname}さんの名前メモを編集`}
                  onClick={() => setEditing({ user, label: user.invite_label })}
                >
                  編集
                </button>
              </div>
              <div>
                <dt>登録日</dt>
                <dd>{formatDate(user.created_at)}</dd>
              </div>
              <div>
                <dt>作品</dt>
                <dd>
                  {user.work_count}件（写真 {formatBytes(user.image_bytes)}）
                </dd>
              </div>
            </dl>
            {user.id !== me.id && (
              <div className="mt-3 flex flex-wrap gap-2">
                {user.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={busy}
                      onClick={() => act(`${user.nickname}さんを承認しました`, () => setUserStatus(user.id, 'approved'))}
                    >
                      承認する
                    </button>
                    <button type="button" className="btn-plain" disabled={busy} onClick={() => remove(user)}>
                      断る
                    </button>
                  </>
                )}
                {user.status !== 'pending' && (
                  <>
                    {user.status === 'approved' ? (
                      <button type="button" className="btn-plain" disabled={busy} onClick={() => suspend(user)}>
                        利用停止
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busy}
                        onClick={() => act('利用を再開しました', () => setUserStatus(user.id, 'approved'))}
                      >
                        利用を再開
                      </button>
                    )}
                    {user.role === 'student' && (
                      <button type="button" className="btn-plain" disabled={busy} onClick={() => reset(user)}>
                        パスワードを作りなおす
                      </button>
                    )}
                    <button type="button" className="btn-plain" disabled={busy} onClick={() => changeRole(user)}>
                      {user.role === 'student' ? '先生に変える' : '生徒に変える'}
                    </button>
                    <button
                      type="button"
                      className="btn-plain hover:border-pink hover:text-pink"
                      disabled={busy}
                      onClick={() => remove(user)}
                    >
                      削除
                    </button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing && (
        <Modal title={`${editing.user.nickname}さんの名前メモ`} onClose={() => setEditing(null)}>
          <form onSubmit={saveLabel} className="space-y-5">
            <Field label="名前メモ" hint="先生だけに見えます。生徒には表示されません。" count={editing.label.length} max={50}>
              {(ids) => (
                <input
                  {...ids}
                  className="field"
                  autoComplete="off"
                  maxLength={50}
                  value={editing.label}
                  onChange={(event) => setEditing({ ...editing, label: event.target.value })}
                />
              )}
            </Field>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn-plain" onClick={() => setEditing(null)}>
                やめる
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                保存する
              </button>
            </div>
          </form>
        </Modal>
      )}
      {newPassword && (
        <Modal title="新しいパスワード" onClose={() => setNewPassword(null)}>
          <p>{newPassword.user.nickname}さんに伝えてください。この画面を閉じると、もう表示できません。</p>
          <p className="my-5 rounded-xl bg-wall py-4 text-center font-mono text-2xl font-bold tracking-wider select-all">
            {newPassword.password}
          </p>
          <p className="text-sm text-sub">ログインしたあと、設定から好きなパスワードに変えられます。</p>
        </Modal>
      )}
    </>
  )
}
