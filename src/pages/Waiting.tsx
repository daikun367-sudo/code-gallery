import { useState } from 'react'
import { AuthCard } from '../components/AuthCard'
import { useFeedback } from '../components/Feedback'
import { useAuth, useMe } from '../lib/auth'
import { useTitle } from '../lib/hooks'

export function Waiting() {
  const me = useMe()
  const { reload, signOut } = useAuth()
  const { notify } = useFeedback()
  const [busy, setBusy] = useState(false)
  const pending = me.status === 'pending'
  useTitle(pending ? '承認待ち' : '利用停止中')

  async function check() {
    setBusy(true)
    await reload()
    setBusy(false)
    notify('確認しました')
  }

  return (
    <AuthCard title={pending ? '先生の承認を待っています' : 'このアカウントは利用停止中です'}>
      <p>
        {pending
          ? `${me.nickname}さんの登録を受けつけました。先生が承認すると、作品を見たり投稿したりできます。`
          : 'くわしいことは先生に聞いてください。'}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-primary flex-1" disabled={busy} onClick={check}>
          もう一度確認する
        </button>
        <button type="button" className="btn-plain flex-1" onClick={signOut}>
          ログアウト
        </button>
      </div>
    </AuthCard>
  )
}
