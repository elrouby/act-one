import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import './auth.css'

export default function Register() {
  const { session, profile, loading, profileError, retryProfile } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!name.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      })

      if (error) {
        setError(error.message)
      } else if (!data.session) {
        setMessage('If this address can register, a confirmation link will be sent. Open it in this browser to complete registration, then sign in.')
      }

      setPassword('')
      setConfirmPassword('')
    } catch {
      setError('Unable to register. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  if (session && profile) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/profile'} replace />
  }

  return (
    <section className="auth-page">
      <div className="auth-card" data-html2canvas-ignore="true">
        <img className="auth-logo" src={import.meta.env.BASE_URL + 'images/logo.webp'} alt="ACT ONE" />
        <h1>Create your account</h1>

        {session ? (
          <>
            <p role="status">{loading ? 'Checking your account…' : profileError || 'Checking your profile…'}</p>
            {!loading && <button className="auth-submit" onClick={retryProfile}>Try again</button>}
          </>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="register-name">Full name</label>
            <input id="register-name" autoComplete="name" required maxLength={150} value={name} onChange={e => setName(e.target.value)} />
            <label htmlFor="register-email">Email address</label>
            <input id="register-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
            <label htmlFor="register-password">Password</label>
            <input id="register-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
            <label htmlFor="register-confirm">Confirm password</label>
            <input id="register-confirm" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
            {error && <p className="auth-error" role="alert">{error}</p>}
            {message && <p className="auth-success" role="status">{message}</p>}
            <button type="submit" className="auth-submit" disabled={busy || loading}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
            <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          </form>
        )}
      </div>
    </section>
  )
}
