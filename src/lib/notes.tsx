import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { listUserLabels } from './api'
import { useAuth } from './auth'

type NotesValue = { notes: Record<string, string>; reload: () => Promise<void> }

const NotesContext = createContext<NotesValue>({ notes: {}, reload: async () => {} })

export function NotesProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const teacherId = profile?.role === 'teacher' && profile.status === 'approved' ? profile.id : null
  const [notes, setNotes] = useState<Record<string, string>>({})

  const reload = useCallback(async () => {
    if (!teacherId) return
    try {
      const rows = await listUserLabels()
      setNotes(Object.fromEntries(rows.map((row) => [row.user_id, row.label])))
    } catch {
      setNotes({})
    }
  }, [teacherId])

  useEffect(() => {
    setNotes({})
    void reload()
  }, [reload])

  const value = useMemo(() => ({ notes: teacherId ? notes : {}, reload }), [teacherId, notes, reload])
  return <NotesContext value={value}>{children}</NotesContext>
}

export const useNotes = () => use(NotesContext)
