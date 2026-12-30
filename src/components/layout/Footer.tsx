
import { Link } from 'react-router-dom'
import './layout.css'

export default function Footer() {
  return (
    <footer className="hotel-footer">

      <div className="footer-grid">

        <div className="footer-brand">
          <img
            src={`${import.meta.env.BASE_URL}images/logo.webp`}
            alt="ACT ONE Hotel"
          />

          <p>
            Where luxury, hospitality and the art
            of storytelling come together.
          </p>
        </div>

        <div className="footer-column">
          <h3>Explore</h3>

          <Link to="/">Home</Link>
          <Link to="/rooms">Rooms</Link>
          <Link to="/facilities">Facilities</Link>
          <Link to="/about">About Us</Link>
          <Link to="/contact">Contact</Link>
        </div>

        <div className="footer-column">
          <h3>Experiences</h3>

          <Link to="/facilities">Hotel</Link>
          <Link to="/facilities">Theatre</Link>
          <Link to="/facilities">Cinema</Link>
          <Link to="/facilities">Resort</Link>
        </div>

        <div className="footer-column">
          <h3>ACT ONE</h3>

          <p>Where Stories Come to Life</p>

          <Link to="/contact">
            Get in touch
          </Link>
        </div>

      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} ACT ONE.
        All rights reserved.
      </div>

    </footer>
  )
}
