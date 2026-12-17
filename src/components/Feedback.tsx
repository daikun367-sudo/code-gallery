import { CircleAlert, CircleCheck } from 'lucide-react'
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { toMessage } from '../lib/errors'
import { Modal } from './Modal'

type ConfirmOptions = { title: string; message: string; action: string; danger?: boolean }
type FeedbackValue = {
  notify: (message: string) => void
  notifyError: (error: unknown) => void
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

const FeedbackContext = createContext<FeedbackValue | null>(null)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null)
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null)
  const timer = useRef(0)
  const answer = useRef<(value: boolean) => void>(() => {})

  const show = useCallback((text: string, error: boolean) => {
    clearTimeout(timer.current)
    setToast({ text, error })
    timer.current = window.setTimeout(() => setToast(null), error ? 7000 : 3500)
  }, [])

  const value = useMemo<FeedbackValue>(
    () => ({
      notify: (message) => show(message, false),
      notifyError: (error) => show(toMessage(error), true),
      confirm: (options) =>
        new Promise((resolve) => {
          answer.current = resolve
          setDialog(options)
        }),
    }),
    [show],
  )

  const close = (result: boolean) => {
    setDialog(null)
    answer.current(result)
  }

  return (
    <FeedbackContext value={value}>
      {children}
      {dialog && (
        <Modal title={dialog.title} onClose={() => close(false)}>
          <p className="whitespace-pre-line">{dialog.message}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className="btn-plain" onClick={() => close(false)}>
              やめる
            </button>
            <button
              type="button"
              className={dialog.danger ? 'btn-danger' : 'btn-primary'}
              onClick={() => close(true)}
            >
              {dialog.action}
            </button>
          </div>
        </Modal>
      )}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center md:bottom-8"
      >
        {toast && (
          <p
            className={`pointer-events-auto flex max-w-lg items-center gap-2 rounded-xl px-4 py-3 font-bold text-white shadow-lg ${toast.error ? 'bg-pink' : 'bg-ink'}`}
          >
            {toast.error ? <CircleAlert className="shrink-0" size={20} /> : <CircleCheck className="shrink-0" size={20} />}
            {toast.text}
          </p>
        )}
      </div>
    </FeedbackContext>
  )
}

export function useFeedback() {
  const value = use(FeedbackContext)
  if (!value) throw new Error('FeedbackProvider is missing')
  return value
}
