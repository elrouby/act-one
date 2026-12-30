
import { useEffect, useState } from 'react'
import './animations.css'

export default function CurtainIntro() {
  const [visible, setVisible] = useState(true)
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    if (!visible) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const openTimer = window.setTimeout(() => {
      setOpening(true)
    }, 1200)

    const closeTimer = window.setTimeout(() => {
      setVisible(false)
    }, 3800)

    return () => {
      window.clearTimeout(openTimer)
      window.clearTimeout(closeTimer)

      document.body.style.overflow = previousOverflow
    }
  }, [visible])

  if (!visible) return null

  return (
    <div
      className={`curtain-intro ${opening ? 'curtain-opening' : ''}`}
      role="dialog"
      aria-label="ACT ONE introduction"
    >

      <div className="theatre-curtain curtain-left">
        <div className="curtain-trim" />
      </div>

      <div className="theatre-curtain curtain-right">
        <div className="curtain-trim" />
      </div>

      <div className="curtain-brand">

        <img
          src={`${import.meta.env.BASE_URL}images/logo.webp`}
          alt="ACT ONE Hotel"
        />

        <p>WHERE STORIES COME TO LIFE</p>

      </div>

      <button
        type="button"
        className="skip-intro"
        onClick={() => setVisible(false)}
      >
        Skip Intro
      </button>

    </div>
  )
}
