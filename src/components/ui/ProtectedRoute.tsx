import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import '../../pages/auth/auth.css'

export default function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { session, profile, loading, profileError, retryProfile } = useAuth()

  if (loading) {
    return <section className="auth-page"><p role="status">Checking your account…</p></section>
  }

  if (!session) return <Navigate to="/login" replace />

  if (profileError || !profile) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <h1>Account unavailable</h1>
          <p className="auth-error" role="alert">{profileError || 'Your profile could not be verified.'}</p>
          <button className="auth-submit" onClick={retryProfile}>Try again</button>
        </div>
      </section>
    )
  }

  if (adminOnly && profile.role !== 'admin') {
    return <Navigate to="/profile" replace />
  }

  return <Outlet />
}
