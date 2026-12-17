import { LogOut } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useFeedback } from '../components/Feedback'
import { PasswordInput } from '../components/PasswordInput'
import { Field, FormError } from '../components/ui'
import { updateProfile } from '../lib/api'
import { useAuth, useMe } from '../lib/auth'
import { BIO_MAX, NICKNAME_MAX, PASSWORD_MIN } from '../lib/constants'
import { toMessage } from '../lib/errors'
import { useTitle } from '../lib/hooks'
import { supabase } from '../lib/supabase'

function ProfileForm() {
  const me = useMe()
  const { reload } = useAuth()
  const { notify } = useFeedback()
  const [nickname, setNickname] = useState(me.nickname)
  const [bio, setBio] = useState(me.bio)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!nickname.trim()) return setError('ニックネームを入力してください。')
    setBusy(true)
    setError(null)
    try {
      await updateProfile(me.id, { nickname: nickname.trim(), bio: bio.trim() })
      await reload()
      notify('プロフィールを保存しました')
    } catch (cause) {
      setError(toMessage(cause))
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit} className="panel space-y-5 p-5">
      <h2 className="text-xl">プロフィール</h2>
      <Field label="ニックネーム" hint="本名は使わないでください。" count={nickname.length} max={NICKNAME_MAX}>
        {(ids) => (
          <input {...ids} className="field" maxLength={NICKNAME_MAX} required value={nickname} onChange={(event) => setNickname(event.target.value)} />
        )}
      </Field>
      <Field label="自己紹介" count={bio.length} max={BIO_MAX}>
        {(ids) => (
          <textarea {...ids} className="field" rows={4} maxLength={BIO_MAX} value={bio} onChange={(event) => setBio(event.target.value)} />
        )}
      </Field>
      <FormError message={error} />
      <button type="submit" className="btn-primary" disabled={busy}>
        保存する
      </button>
    </form>
  )
}

function PasswordForm() {
  const { notify } = useFeedback()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const { error: cause } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (cause) return setError(toMessage(cause))
    setPassword('')
    notify('パスワードを変更しました')
  }

  return (
    <form onSubmit={submit} className="panel space-y-5 p-5">
      <h2 className="text-xl">パスワードの変更</h2>
      <Field label="新しいパスワード" hint={`${PASSWORD_MIN}文字以上`}>
        {(ids) => (
          <PasswordInput
            {...ids}
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            maxLength={72}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
      </Field>
      <FormError message={error} />
      <button type="submit" className="btn-primary" disabled={busy}>
        変更する
      </button>
    </form>
  )
}

export function Settings() {
  useTitle('設定')
  const { signOut } = useAuth()
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl">設定</h1>
      <ProfileForm />
      <PasswordForm />
      <button type="button" className="btn-plain" onClick={signOut}>
        <LogOut size={20} aria-hidden />
        ログアウト
      </button>
    </div>
  )
}
