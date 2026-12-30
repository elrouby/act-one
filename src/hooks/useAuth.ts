import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  role: 'customer' | 'admin'
}

export interface AuthState {
  session: Session | null
  profile: Profile | null
  loading: boolean
  profileError: string | null
  retryProfile: () => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | undefined>(undefined)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
