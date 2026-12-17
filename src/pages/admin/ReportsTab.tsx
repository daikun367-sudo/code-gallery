import { useState } from 'react'
import { Link } from 'react-router'
import { useFeedback } from '../../components/Feedback'
import { Empty, ErrorBox, Loading, MoreButton } from '../../components/ui'
import { deleteComment, deleteWork, listReports, setReportStatus, setWorkHidden } from '../../lib/api'
import { REPORT_REASONS } from '../../lib/constants'
import { formatDateTime } from '../../lib/format'
import { usePages } from '../../lib/hooks'
import type { Report } from '../../lib/types'

export function ReportsTab({ onChange }: { onChange: () => void }) {
  const { notify, notifyError, confirm } = useFeedback()
  const [status, setStatus] = useState<Report['status']>('open')
  const [busy, setBusy] = useState(false)
  const pages = usePages((offset) => listReports(status, offset), [status])

  async function act(message: string, action: () => Promise<unknown>) {
    setBusy(true)
    try {
      await action()
      notify(message)
      await pages.reload()
      onChange()
    } catch (cause) {
      notifyError(cause)
    }
    setBusy(false)
  }

  async function remove(report: Report) {
    const yes = await confirm({
      title: report.work ? 'この作品を削除しますか？' : 'このコメントを削除しますか？',
      message: '元にはもどせません。通報は対応ずみになります。',
      action: '削除する',
      danger: true,
    })
    if (!yes) return
    await act('削除して対応ずみにしました', async () => {
      if (report.work) await deleteWork(report.work)
      if (report.comment) await deleteComment(report.comment.id)
      await setReportStatus(report.id, 'resolved')
    })
  }

  return (
    <>
      <div className="mb-4 flex gap-2" role="group" aria-label="対応の状態">
        {(['open', 'resolved'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={status === key}
            onClick={() => setStatus(key)}
            className={`min-h-11 rounded-xl border-2 px-3 font-bold ${status === key ? 'border-blue bg-blue-soft text-blue' : 'border-line bg-white'}`}
          >
            {key === 'open' ? '未対応' : '対応ずみ'}
          </button>
        ))}
      </div>
      {pages.error && <ErrorBox message={pages.error} onRetry={pages.reload} />}
      {!pages.error && !pages.items && <Loading />}
      {pages.items?.length === 0 && <Empty title={status === 'open' ? '未対応の通報はありません' : '対応ずみの通報はありません'} />}
      <ul className="space-y-3">
        {pages.items?.map((report) => {
          const workId = report.work?.id ?? report.comment?.work_id
          return (
            <li key={report.id} className="panel p-4">
              <p className="font-bold text-pink">{REPORT_REASONS[report.reason]}</p>
              <p className="text-sm text-sub">
                {report.reporter?.nickname ?? '退会したユーザー'}さんから・{formatDateTime(report.created_at)}
                {report.handled_at && `・${formatDateTime(report.handled_at)}に対応`}
              </p>
              {report.detail && <p className="mt-2 whitespace-pre-wrap">{report.detail}</p>}
              <div className="mt-3 rounded-xl bg-wall p-3">
                <p className="text-sm font-bold text-sub">
                  {report.comment ? '通報されたコメント' : report.work ? '通報された作品' : '通報された内容（削除ずみ）'}
                </p>
                <p className="line-clamp-6 whitespace-pre-wrap">{report.snapshot}</p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {workId && (
                  <Link to={`/works/${workId}`} className="btn-plain">
                    作品を見る
                  </Link>
                )}
                {report.status === 'open' ? (
                  <>
                    {report.work && !report.work.is_hidden && (
                      <button
                        type="button"
                        className="btn-plain"
                        disabled={busy}
                        onClick={() =>
                          act('非表示にして対応ずみにしました', async () => {
                            await setWorkHidden(report.work!.id, true)
                            await setReportStatus(report.id, 'resolved')
                          })
                        }
                      >
                        非表示にする
                      </button>
                    )}
                    {(report.work || report.comment) && (
                      <button type="button" className="btn-danger" disabled={busy} onClick={() => remove(report)}>
                        {report.work ? '作品を削除' : 'コメントを削除'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={busy}
                      onClick={() => act('対応ずみにしました', () => setReportStatus(report.id, 'resolved'))}
                    >
                      対応ずみにする
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn-plain"
                    disabled={busy}
                    onClick={() => act('未対応にもどしました', () => setReportStatus(report.id, 'open'))}
                  >
                    未対応にもどす
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <MoreButton show={pages.hasMore} busy={pages.loadingMore} onClick={pages.loadMore} />
    </>
  )
}
