import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import ReservationHistory from '../../components/booking/ReservationHistory'
import TicketHistory from '../../components/booking/TicketHistory'
import '../auth/auth.css'
import '../../components/booking/booking.css'

export default function Profile() {
  const { profile, session } = useAuth()

  return (
    <section className="booking-profile-page">
      <div className="auth-card booking-profile-card" data-html2canvas-ignore="true">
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
        {profile?.role === 'admin' && <Link to="/admin" className="booking-button booking-outline">Admin dashboard</Link>}
      </div>
      {session && <ReservationHistory key={session.user.id} userId={session.user.id} />}
      {session && <TicketHistory key={"tickets-" + session.user.id} userId={session.user.id} />}
    </section>
  )
}
