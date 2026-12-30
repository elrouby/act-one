
import { Link } from 'react-router-dom'

export default function Facilities() {
  return (
    <section className="chapter-page">

      <p className="chapter-number">
        ✦ ACT III — THE EXPERIENCE ✦
      </p>

      <h1 className="chapter-title">
        Beyond the Ordinary
      </h1>

      <div className="chapter-divider" />

      <p className="chapter-description">
        Experience the magic of theatre,
        the excitement of cinema and the
        tranquility of a luxury resort.
        All in one extraordinary destination.
      </p>

      <Link
        to="/about"
        className="chapter-button"
      >
        Discover Our Story
      </Link>

    </section>
  )
}
