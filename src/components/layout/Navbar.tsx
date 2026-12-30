
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

import './layout.css'
import '../../pages/auth/auth.css'

const links = [
  { name: 'Home', path: '/' },
  { name: 'Rooms', path: '/rooms' },
  { name: 'Facilities', path: '/facilities' },
  { name: 'About', path: '/about' },
  { name: 'Contact', path: '/contact' }
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const {
    session,
    profile,
    loading,
    signOut
  } = useAuth()

  async function handleSignOut() {
    setBusy(true)
    setError('')

    try {
      await signOut()
      setMenuOpen(false)
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <header className="hotel-navbar">

      <NavLink
        to="/"
        className="navbar-brand"
        onClick={() => setMenuOpen(false)}
      >
        <img
          src={`${import.meta.env.BASE_URL}images/logo.webp`}
          alt="ACT ONE"
        />
      </NavLink>

      <button
        type="button"
        className="mobile-menu-button"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={menuOpen}
        aria-controls="hotel-navigation"
        onClick={() => setMenuOpen(value => !value)}
      >
        {menuOpen ? <X size={28} /> : <Menu size={28} />}
      </button>

      <nav
        id="hotel-navigation"
        className={`navbar-links ${menuOpen ? 'menu-open' : ''}`}
      >

        {links.map(link => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === '/'}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `navbar-link ${isActive ? 'active' : ''}`
            }
          >
            {link.name}
          </NavLink>
        ))}

        {session ? (
          <>

            <NavLink
              to={profile?.role === 'admin' ? '/admin' : '/profile'}
              className="navbar-book-button"
              onClick={() => setMenuOpen(false)}
            >
              {profile?.role === 'admin' ? 'Admin' : 'My Account'}
            </NavLink>

            <button
              type="button"
              className="auth-navbar-signout"
              onClick={handleSignOut}
              disabled={busy}
            >
              {busy ? 'Signing out…' : 'Sign Out'}
            </button>

          </>
        ) : (
          !loading && (
            <>

              <NavLink
                to="/login"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `navbar-link ${isActive ? 'active' : ''}`
                }
              >
                Sign In
              </NavLink>

              <NavLink
                to="/register"
                className="navbar-book-button"
                onClick={() => setMenuOpen(false)}
              >
                Sign Up
              </NavLink>

            </>
          )
        )}

        {error && (
          <span className="auth-navbar-error" role="alert">
            {error}
          </span>
        )}

      </nav>

    </header>
  )
}
