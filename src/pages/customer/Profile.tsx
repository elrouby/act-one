import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import '../auth/auth.css'

export default function Profile() {
  const { profile, session } = useAuth()

  return (
    <section className="auth-page">
      <div className="auth-card" data-html2canvas-ignore="true">
        <h1>My account</h1>
        <dl className="auth-details">
          <dt>Full name</dt>
          <dd>{profile?.full_name || 'Not provided'}</dd>
          <dt>Email</dt>
          <dd>{session?.user.email || 'Not provided'}</dd>
          <dt>Phone</dt>
          <dd>{profile?.phone || 'Not provided'}</dd>
          <dt>Account type</dt>
          <dd>{profile?.role === 'admin' ? 'Administrator' : 'Customer'}</dd>
        </dl>
        <Link to="/rooms" className="auth-submit">Explore rooms</Link>
      </div>
    </section>
  )
}
