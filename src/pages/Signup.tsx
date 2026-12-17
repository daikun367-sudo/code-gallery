import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AuthCard } from '../components/AuthCard'
import { PasswordInput } from '../components/PasswordInput'
import { Field, FormError } from '../components/ui'
import { useAuth } from '../lib/auth'
import { NICKNAME_MAX, PASSWORD_MIN } from '../lib/constants'
import { toMessage } from '../lib/errors'
import { useTitle } from '../lib/hooks'

export function Signup() {
  useTitle('新しく登録する')
  const { signUp } = useAuth()
  const [params] = useSearchParams()
  const invited = params.get('code') ?? ''
  const [code, setCode] = useState(invited)
  const [nickname, setNickname] = useState('')
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => setCode(invited), [invited])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!nickname.trim()) return setError('ニックネームを入力してください。')
    if (!/^[a-z0-9_]{3,20}$/i.test(loginId.trim())) {
      return setError('ログインIDは、半角の英数字と「_」で3〜20文字にしてください。')
    }
    setBusy(true)
    setError(null)
    try {
      await signUp({ code, nickname, loginId, password })
    } catch (cause) {
      setError(toMessage(cause))
      setBusy(false)
    }
  }

  return (
    <AuthCard title="新しく登録する">
      <form onSubmit={submit} className="space-y-5">
        <Field label="招待コード" hint="先生からもらった10文字のコードです。">
          {(ids) => (
            <input
              {...ids}
              className="field font-mono tracking-widest uppercase"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          )}
        </Field>
        <Field label="ニックネーム" hint="みんなに見える名前です。本名は使わないでください。" count={nickname.length} max={NICKNAME_MAX}>
          {(ids) => (
            <input
              {...ids}
              className="field"
              autoComplete="nickname"
              maxLength={NICKNAME_MAX}
              required
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
            />
          )}
        </Field>
        <Field label="ログインID" hint="半角の英数字と「_」で3〜20文字。ほかの生徒には見えません。">
          {(ids) => (
            <input
              {...ids}
              className="field"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
              required
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
            />
          )}
        </Field>
        <Field label="パスワード" hint={`${PASSWORD_MIN}文字以上。ほかのサイトとちがうものにしてください。`}>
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
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          登録する
        </button>
      </form>
      <p className="mt-6 border-t border-line pt-5 text-center">
        <Link to="/" className="font-bold text-blue hover:underline">
          ログインにもどる
        </Link>
      </p>
    </AuthCard>
  )
}
