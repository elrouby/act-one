import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, BedDouble, CalendarDays, Film, Clapperboard, Armchair, Ticket, ArrowLeft, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import '../../pages/admin/admin.css'

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  async function logout() {
    setError('')
    setLoggingOut(true)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-mobile-header">
        <Link to="/admin" className="admin-mobile-brand">ACT ONE <span>Admin</span></Link>
        <button type="button" className="admin-icon-button"
          aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}
          aria-expanded={menuOpen} aria-controls="admin-navigation"
          onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>
      {menuOpen && <button type="button" className="admin-backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <aside id="admin-navigation" className={'admin-sidebar' + (menuOpen ? ' admin-sidebar-open' : '')}>
        <Link to="/admin" className="admin-brand" onClick={() => setMenuOpen(false)}>
          <img src={import.meta.env.BASE_URL + 'images/logo.webp'} alt="ACT ONE" />
          <span>Administration</span>
        </Link>
        <nav className="admin-nav" aria-label="Administration">
          <NavLink to="/admin" end onClick={() => setMenuOpen(false)}>
            <LayoutDashboard size={19} /> Overview
          </NavLink>
          <NavLink to="/admin/rooms" onClick={() => setMenuOpen(false)}>
            <BedDouble size={19} /> Hotel rooms
          </NavLink>
          <NavLink to="/admin/reservations" onClick={() => setMenuOpen(false)}>
            <CalendarDays size={19} /> Reservations
          </NavLink>
          <NavLink to="/admin/halls" onClick={() => setMenuOpen(false)}>
            <Film size={19} /> Cinema &amp; theatre halls
          </NavLink>
          <NavLink to="/admin/shows" onClick={() => setMenuOpen(false)}>
            <Clapperboard size={19} /> Shows &amp; showtimes
          </NavLink>
          <NavLink to="/admin/seats" onClick={() => setMenuOpen(false)}>
            <Armchair size={19} /> Seat configuration
          </NavLink>
          <NavLink to="/admin/tickets" onClick={() => setMenuOpen(false)}>
            <Ticket size={19} /> Ticket reservations
          </NavLink>
        </nav>
        <div className="admin-sidebar-bottom">
          <p className="admin-account-name">{profile?.full_name || 'Administrator'}</p>
          <p className="admin-small">Administrator</p>
          <Link to="/" onClick={() => setMenuOpen(false)}><ArrowLeft size={17} /> View website</Link>
          <button type="button" onClick={logout} disabled={loggingOut}>
            <LogOut size={17} /> {loggingOut ? 'Signing out…' : 'Sign out'}
          </button>
          {error && <p className="admin-error" role="alert">{error}</p>}
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
