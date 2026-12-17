import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthCard } from '../components/AuthCard'
import { PasswordInput } from '../components/PasswordInput'
import { Field, FormError } from '../components/ui'
import { useAuth } from '../lib/auth'
import { toMessage } from '../lib/errors'
import { useTitle } from '../lib/hooks'

export function Login() {
  useTitle('ログイン')
  const { signIn } = useAuth()
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signIn(loginId, password)
    } catch (cause) {
      setError(toMessage(cause))
      setBusy(false)
    }
  }

  return (
    <AuthCard title="ログイン">
      <form onSubmit={submit} className="space-y-5">
        <Field label="ログインID">
          {(ids) => (
            <input
              {...ids}
              className="field"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={loginId}
              onChange={(event) => setLoginId(event.target.value)}
            />
          )}
        </Field>
        <Field label="パスワード" hint="忘れたときは、先生に新しいパスワードを作ってもらってください。">
          {(ids) => (
            <PasswordInput
              {...ids}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <FormError message={error} />
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          ログイン
        </button>
      </form>
      <p className="mt-6 border-t border-line pt-5 text-center">
        <Link to="/signup" className="font-bold text-blue hover:underline">
          招待コードで新しく登録する
        </Link>
      </p>
    </AuthCard>
  )
}
