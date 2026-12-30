import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { AuthContext } from '../hooks/useAuth'
import type { Profile } from '../hooks/useAuth'

interface ProfileResult {
  id: string
  profile: Profile | null
  error: string | null
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [result, setResult] = useState<ProfileResult | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) setResult(null)
      setInitializing(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id ?? null

  useEffect(() => {
    if (!userId) return
    let active = true

    async function loadProfile() {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name, phone, role')
          .eq('id', userId)
          .maybeSingle()

        if (!active || !userId) return

        if (error || !data || !['customer', 'admin'].includes(data.role)) {
          setResult({
            id: userId,
            profile: null,
            error: error?.message ?? 'Your account profile could not be verified.'
          })
          return
        }

        setResult({ id: userId, profile: data as Profile, error: null })
      } catch {
        if (active && userId) {
          setResult({ id: userId, profile: null, error: 'Unable to load your account. Please try again.' })
        }
      }
    }

    void loadProfile()
    return () => { active = false }
  }, [userId, retry])

  async function signOut() {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
  }

  const current = result?.id === userId ? result : null

  return (
    <AuthContext.Provider value={{
      session,
      profile: current?.profile ?? null,
      loading: initializing || (!!userId && !current),
      profileError: current?.error ?? null,
      retryProfile: () => {
        setResult(null)
        setRetry(value => value + 1)
      },
      signOut
    }}>
      {children}
    </AuthContext.Provider>
  )
}
