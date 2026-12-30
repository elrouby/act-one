import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import '../auth/auth.css'

export default function Dashboard() {
  const { profile } = useAuth()
  return (
    <section className="auth-page">
      <div className="auth-card">
        <p className="auth-eyebrow">ACT ONE ADMINISTRATION</p>
        <h1>Admin dashboard</h1>
        <p>Welcome, {profile?.full_name || 'Administrator'}.</p>
        <p>Administrator access verified. Hotel management modules will be added in the next phase.</p>
        <Link to="/" className="auth-submit">Return to website</Link>
      </div>
    </section>
  )
}
