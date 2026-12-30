import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import './auth.css'

export default function Login() {
  const { session, profile, loading, profileError, retryProfile } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      })
      if (error) setError(error.message)
    } catch {
      setError('Unable to sign in. Check your connection and try again.')
    } finally {
      setBusy(false)
      setPassword('')
    }
  }

  if (session && profile) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/profile'} replace />
  }

  return (
    <section className="auth-page">
      <div className="auth-card" data-html2canvas-ignore="true">
        <img className="auth-logo" src={import.meta.env.BASE_URL + 'images/logo.webp'} alt="ACT ONE" />
        <h1>Welcome back</h1>

        {session ? (
          <>
            <p role="status">{loading ? 'Checking your account…' : profileError || 'Checking your profile…'}</p>
            {!loading && <button className="auth-submit" onClick={retryProfile}>Try again</button>}
          </>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" className="auth-submit" disabled={busy || loading}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <p className="auth-switch">New to ACT ONE? <Link to="/register">Create an account</Link></p>
          </form>
        )}
      </div>
    </section>
  )
}
