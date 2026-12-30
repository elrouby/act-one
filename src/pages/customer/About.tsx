
import { Link } from 'react-router-dom'

export default function About() {
  return (
    <section className="chapter-page">

      <p className="chapter-number">
        ✦ ACT IV — OUR STORY ✦
      </p>

      <h1 className="chapter-title">
        Where Stories Come to Life
      </h1>

      <div className="chapter-divider" />

      <p className="chapter-description">
        ACT ONE brings together hospitality,
        entertainment and storytelling to create
        an experience that goes beyond a traditional
        hotel stay.
      </p>

      <Link
        to="/contact"
        className="chapter-button"
      >
        Get in Touch
      </Link>

    </section>
  )
}
