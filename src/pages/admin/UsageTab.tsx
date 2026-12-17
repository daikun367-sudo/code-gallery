import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useFeedback } from '../../components/Feedback'
import { ErrorBox, Loading } from '../../components/ui'
import { cleanUnusedImages, getUsage } from '../../lib/api'
import { FREE_PLAN } from '../../lib/constants'
import { formatBytes } from '../../lib/format'
import { useLoad } from '../../lib/hooks'

function Meter({ label, value, max, format }: { label: string; value: number; max: number; format: (value: number) => string }) {
  const ratio = value / max
  const percent = ratio > 0 && ratio < 0.001 ? '0.1%未満' : `${(ratio * 100).toFixed(1)}%`
  const high = ratio >= 0.8
  return (
    <li className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-lg">{label}</h2>
        <p className={`font-round text-2xl font-extrabold tabular-nums ${high ? 'text-pink' : ''}`}>{percent}</p>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={percent}
        className="my-3 h-4 overflow-hidden rounded-full bg-blue-soft"
      >
        <div className={`h-full rounded-full ${high ? 'bg-pink' : 'bg-blue'}`} style={{ width: `${Math.min(100, Math.max(ratio * 100, value ? 1 : 0))}%` }} />
      </div>
      <p className="text-sm text-sub tabular-nums">
        {format(value)} / {format(max)}
      </p>
      {high && <p className="mt-2 font-bold text-pink">無料枠の残りが少なくなっています。</p>}
    </li>
  )
}

export function UsageTab() {
  const { notify, notifyError } = useFeedback()
  const { data, error, reload } = useLoad(getUsage, [])
  const [busy, setBusy] = useState(false)

  async function clean() {
    setBusy(true)
    try {
      const count = await cleanUnusedImages()
      notify(count ? `使われていない写真を${count}枚削除しました` : '使われていない写真はありませんでした')
      await reload()
    } catch (cause) {
      notifyError(cause)
    }
    setBusy(false)
  }

  if (error) return <ErrorBox message={error} onRetry={reload} />
  if (!data) return <Loading />
  const remaining = Math.max(0, Math.floor((FREE_PLAN.storageBytes - data.storage_bytes) / 200000))

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-3">
        <Meter label="写真の保存容量" value={data.storage_bytes} max={FREE_PLAN.storageBytes} format={formatBytes} />
        <Meter label="データベース" value={data.database_bytes} max={FREE_PLAN.databaseBytes} format={formatBytes} />
        <Meter
          label="30日間の利用者"
          value={data.active_users}
          max={FREE_PLAN.activeUsers}
          format={(value) => `${value.toLocaleString('ja-JP')}人`}
        />
      </ul>
      <p className="mt-4">
        作品 {data.work_count}件、写真 {data.image_count}枚。写真はあと約{remaining.toLocaleString('ja-JP')}枚保存できます。
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn-plain" disabled={busy} onClick={clean}>
          使われていない写真を削除
        </button>
        <a href="https://supabase.com/dashboard/org/_/usage" target="_blank" rel="noopener noreferrer" className="btn-plain">
          <ExternalLink size={18} aria-hidden />
          通信量をSupabaseで見る
        </a>
      </div>
    </>
  )
}
