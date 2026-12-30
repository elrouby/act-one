
import { Link } from 'react-router-dom'

export default function Contact() {
  return (
    <section className="chapter-page">

      <p className="chapter-number">
        ✦ ACT V — YOUR NEXT CHAPTER ✦
      </p>

      <h1 className="chapter-title">
        Let Your Story Begin
      </h1>

      <div className="chapter-divider" />

      <p className="chapter-description">
        Your next extraordinary experience
        begins with ACT ONE.
        We look forward to welcoming you.
      </p>

      <Link
        to="/"
        className="chapter-button"
      >
        Return to the Beginning
      </Link>

    </section>
  )
}
