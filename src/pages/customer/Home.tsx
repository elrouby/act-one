
import { Link } from 'react-router-dom'
import './home.css'

const image = (name: string) =>
  `${import.meta.env.BASE_URL}images/${name}`

const rooms = [
  {
    name: 'Single Room',
    image: 'adel-suite.png',
    description: 'An intimate retreat for the individual traveller.'
  },
  {
    name: 'Double Room',
    image: 'legends-suite.png',
    description: 'An elegant escape designed to be shared.'
  },
  {
    name: 'Royal Suite',
    image: 'hotel-suite.png',
    description: 'An extraordinary experience of comfort and luxury.'
  }
]

const experiences = [
  {
    name: 'Cinema',
    image: 'cinema-palace.png',
    description: 'Rediscover the magic of the silver screen.'
  },
  {
    name: 'Cinema Lounge',
    image: 'cinema-lounge.png',
    description: 'Relax in an atmosphere inspired by classic Egyptian cinema.'
  }
]

export default function Home() {
  return (
    <div className="act-home">

      {/* HERO SECTION */}

      <section className="act-hero">

        <img
          className="act-hero-image"
          src={image('hero.png')}
          alt="Cinematic hotel reception inspired by Adel Imam"
          fetchPriority="high"
        />

        <div className="act-hero-shade" />

        <div className="act-hero-content">

          <p className="act-eyebrow">
            HOTEL · THEATRE · CINEMA · RESORT
          </p>

          <h1>
            Every Stay
            <span>Tells a Story.</span>
          </h1>

          <p className="act-hero-description">
            Step into a world where the golden age of Egyptian
            cinema meets modern luxury.
          </p>

          <div className="act-actions">

            <Link to="/rooms" className="act-btn act-btn-gold">
              Discover Your Stay
            </Link>

            <Link to="/about" className="act-btn act-btn-outline">
              Our Story
            </Link>

          </div>

        </div>

      </section>

      {/* HOTEL INTRODUCTION */}

      <section className="act-section act-introduction">

        <div className="act-intro-image">

          <img
            src={image('lobby.png')}
            alt="ACT ONE hotel lobby concept"
            loading="lazy"
          />

          <div className="act-image-frame" />

        </div>

        <div className="act-intro-content">

          <p className="act-eyebrow">
            WELCOME TO ACT ONE
          </p>

          <h2>
            Beyond Hospitality.
            <span>Beyond the Ordinary.</span>
          </h2>

          <div className="act-gold-line" />

          <p>
            ACT ONE celebrates the timeless beauty of Egyptian
            cinema through an extraordinary hospitality experience.
          </p>

          <p>
            From beautifully designed rooms to cinematic experiences,
            every space invites you to become part of a new story.
          </p>

          <Link to="/about" className="act-text-link">
            Discover our story →
          </Link>

        </div>

      </section>

      {/* ACCOMMODATION */}

      <section className="act-section act-accommodation">

        <div className="act-section-heading">

          <p className="act-eyebrow">
            ACCOMMODATION
          </p>

          <h2>Find Your Perfect Stay</h2>

          <div className="act-gold-line" />

          <p>
            Three distinctive accommodation styles.
            One unforgettable experience.
          </p>

        </div>

        <div className="act-room-grid">

          {rooms.map(room => (
            <article className="act-room-card" key={room.name}>

              <div className="act-room-image">
                <img
                  src={image(room.image)}
                  alt={`${room.name} interior concept`}
                  loading="lazy"
                />
              </div>

              <div className="act-room-content">

                <h3>{room.name}</h3>

                <p>{room.description}</p>

                <Link to="/rooms" className="act-text-link">
                  Explore rooms →
                </Link>

              </div>

            </article>
          ))}

        </div>

        <div className="act-centered-action">

          <Link to="/rooms" className="act-btn act-btn-outline">
            View All Rooms
          </Link>

        </div>

      </section>

      {/* EGYPTIAN CINEMA HERITAGE */}

      <section className="act-section act-heritage">

        <div className="act-section-heading">

          <p className="act-eyebrow">
            A TRIBUTE TO EGYPTIAN CINEMA
          </p>

          <h2>Legends Never Fade</h2>

          <div className="act-gold-line" />

          <p>
            Celebrating the artists and stories that shaped
            generations of Egyptian cinema.
          </p>

        </div>

        <div className="act-heritage-grid">

          <article className="act-portrait">

            <img
              src={image('rushdy-lounge.png')}
              alt="AI-generated tribute to Rushdy Abaza"
              loading="lazy"
            />

            <div className="act-portrait-caption">
              <h3>Rushdy Abaza</h3>
              <p lang="ar" dir="rtl">رشدي أباظة</p>
            </div>

          </article>

          <article className="act-portrait">

            <img
              src={image('soad-lounge.png')}
              alt="AI-generated tribute to Soad Hosny"
              loading="lazy"
            />

            <div className="act-portrait-caption">
              <h3>Soad Hosny</h3>
              <p lang="ar" dir="rtl">سعاد حسني</p>
            </div>

          </article>

        </div>

        <p className="act-artwork-note">
          Artistic AI-generated tributes to Egyptian cinema legends.
        </p>

      </section>

      {/* ENTERTAINMENT */}

      <section className="act-section act-experiences">

        <div className="act-section-heading">

          <p className="act-eyebrow">
            DISCOVER OUR WORLD
          </p>

          <h2>More Than a Hotel</h2>

          <div className="act-gold-line" />

        </div>

        <div className="act-experience-grid">

          {experiences.map(experience => (
            <Link
              to="/facilities"
              className="act-experience-card"
              key={experience.name}
            >

              <img
                src={image(experience.image)}
                alt={`${experience.name} concept`}
                loading="lazy"
              />

              <div className="act-experience-content">

                <h3>{experience.name}</h3>

                <p>{experience.description}</p>

                <span>Discover more →</span>

              </div>

            </Link>
          ))}

        </div>

      </section>

      {/* FINAL CALL TO ACTION */}

      <section className="act-reserve">

        <p className="act-eyebrow">
          YOUR NEXT CHAPTER
        </p>

        <h2>Your Story Begins Here.</h2>

        <p>
          Make your next stay an unforgettable experience.
        </p>

        <Link to="/rooms" className="act-btn act-btn-gold">
          Explore Accommodation
        </Link>

      </section>

    </div>
  )
}
