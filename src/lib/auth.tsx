import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getProfile } from './api'
import { LOGIN_DOMAIN } from './constants'
import { clearSignedImages } from './signedImages'
import { supabase } from './supabase'
import type { Profile } from './types'

type AuthValue = {
  state: 'loading' | 'signedOut' | 'error' | 'ready'
  profile: Profile | null
  reload: () => Promise<void>
  signIn: (loginId: string, password: string) => Promise<void>
  signUp: (values: { code: string; nickname: string; loginId: string; password: string }) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)
const toEmail = (loginId: string) => `${loginId.trim().toLowerCase()}@${LOGIN_DOMAIN}`

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut({ scope: 'local' })
    clearSignedImages()
  }, [])

  const reload = useCallback(async () => {
    if (!userId) return
    try {
      const next = await getProfile(userId)
      if (!next) {
        await signOut()
        return
      }
      setProfile(next)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [userId, signOut])

  useEffect(() => {
    setProfile(null)
    setFailed(false)
    if (!userId) return
    void reload()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [userId, reload])

  const signIn = useCallback(async (loginId: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: toEmail(loginId), password })
    if (error) throw error
  }, [])

  const signUp = useCallback<AuthValue['signUp']>(async ({ code, nickname, loginId, password }) => {
    const { error } = await supabase.auth.signUp({
      email: toEmail(loginId),
      password,
      options: { data: { invite_code: code.trim().toUpperCase(), nickname: nickname.trim() } },
    })
    if (error) throw error
  }, [])

  const value = useMemo<AuthValue>(() => {
    const current = profile && profile.id === userId ? profile : null
    const state =
      userId === undefined ? 'loading' : userId === null ? 'signedOut' : current ? 'ready' : failed ? 'error' : 'loading'
    return { state, profile: current, reload, signIn, signUp, signOut }
  }, [userId, profile, failed, reload, signIn, signUp, signOut])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const value = use(AuthContext)
  if (!value) throw new Error('AuthProvider is missing')
  return value
}

export function useMe() {
  const { profile } = useAuth()
  if (!profile) throw new Error('Not signed in')
  return profile
}
