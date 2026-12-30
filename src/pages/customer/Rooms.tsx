
import { Link } from 'react-router-dom'

export default function Rooms() {
  return (
    <section className="chapter-page">

      <p className="chapter-number">
        ✦ ACT II — THE STAY ✦
      </p>

      <h1 className="chapter-title">
        The Art of Staying
      </h1>

      <div className="chapter-divider" />

      <p className="chapter-description">
        From elegant single rooms to luxurious
        double rooms and extraordinary royal suites,
        discover your perfect retreat.
      </p>

      <Link
        to="/facilities"
        className="chapter-button"
      >
        Discover Our Facilities
      </Link>

    </section>
  )
}
