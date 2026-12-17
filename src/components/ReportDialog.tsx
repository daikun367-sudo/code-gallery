import { useState, type FormEvent } from 'react'
import { addReport } from '../lib/api'
import { REPORT_REASONS } from '../lib/constants'
import { toMessage } from '../lib/errors'
import type { ReportReason } from '../lib/types'
import { useFeedback } from './Feedback'
import { Modal } from './Modal'
import { Field, FormError } from './ui'

export type ReportTarget = { work_id: string } | { comment_id: string }

export function ReportDialog({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const { notify } = useFeedback()
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [detail, setDetail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!reason) {
      setError('理由をえらんでください。')
      return
    }
    setBusy(true)
    try {
      await addReport(target, reason, detail.trim())
      notify('先生に通報しました')
      onClose()
    } catch (cause) {
      setError(toMessage(cause))
      setBusy(false)
    }
  }

  return (
    <Modal title="先生に通報する" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p>通報したことは、ほかの生徒には伝わりません。</p>
        <fieldset className="space-y-2">
          <legend className="mb-1 font-bold">理由</legend>
          {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
            <label
              key={key}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 border-line px-3 has-checked:border-blue has-checked:bg-blue-soft"
            >
              <input type="radio" name="reason" className="size-5 accent-blue" checked={reason === key} onChange={() => setReason(key)} />
              {REPORT_REASONS[key]}
            </label>
          ))}
        </fieldset>
        <Field label="くわしい内容" count={detail.length} max={500}>
          {(ids) => (
            <textarea {...ids} className="field" rows={3} maxLength={500} value={detail} onChange={(event) => setDetail(event.target.value)} />
          )}
        </Field>
        <FormError message={error} />
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-plain" onClick={onClose}>
            やめる
          </button>
          <button type="submit" className="btn-danger" disabled={busy}>
            通報する
          </button>
        </div>
      </form>
    </Modal>
  )
}
