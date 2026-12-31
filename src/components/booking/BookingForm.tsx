import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { Room } from '../../services/roomService'
import { bookingError, formatDate, getRoomQuote, hotelToday, money, nextDay, reserveRoom } from '../../services/reservationService'
import type { RoomQuote } from '../../services/reservationService'
import './booking.css'

export default function BookingForm({ room }: { room: Room }) {
  const { session, profile, loading } = useAuth()
  const [checkIn, setCheckIn] = useState(hotelToday)
  const [checkOut, setCheckOut] = useState(() => nextDay(hotelToday()))
  const [guests, setGuests] = useState('1')
  const [quote, setQuote] = useState<RoomQuote | null>(null)
  const [busy, setBusy] = useState<'quote' | 'booking' | null>(null)
  const [error, setError] = useState('')
  const [reference, setReference] = useState('')
  const input = { roomId: room.id, checkIn, checkOut, guests: Number(guests) }

  function resetQuote() {
    setQuote(null)
    setError('')
  }

  async function checkAvailability(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    resetQuote()
    setBusy('quote')
    try {
      if (!checkIn || !checkOut || checkIn < hotelToday() || checkOut <= checkIn) {
        throw new Error('Please choose valid check-in and check-out dates.')
      }
      if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > room.max_guests) {
        throw new Error('Choose a valid number of guests.')
      }
      setQuote(await getRoomQuote(input))
    } catch (err) {
      setError(bookingError(err))
    } finally {
      setBusy(null)
    }
  }

  async function submitBooking() {
    if (busy || reference || !quote?.available || !session || !profile) return
    setBusy('booking')
    setError('')
    try {
      const current = await getRoomQuote(input)
      if (!current.available || Number(current.total_price) !== Number(quote.total_price)) {
        setQuote(current)
        setError(current.available ? 'The price has changed. Review the updated total and confirm again.' : 'This room is no longer available for these dates.')
        return
      }
      setReference(await reserveRoom(input))
    } catch (err) {
      setQuote(null)
      setError(bookingError(err) + ' Check My account before retrying if you are unsure whether the booking was saved.')
    } finally {
      setBusy(null)
    }
  }

  if (reference) return <div className="booking-form booking-success" role="status">
    <h3>Reservation received</h3>
    <p>{room.name} · {formatDate(checkIn)} – {formatDate(checkOut)}</p>
    <p>Your booking is pending administrator approval. No online payment is required.</p>
    <span className="booking-reference">Reference: {reference}</span>
    <Link to="/profile" className="booking-button">View my reservations</Link>
  </div>

  return <div className="booking-form" data-html2canvas-ignore="true">
    <h3>Plan your stay</h3>
    <form onSubmit={checkAvailability}>
      <fieldset disabled={busy !== null}>
        <div className="booking-dates">
          <label>Check-in
            <input type="date" value={checkIn} min={hotelToday()} required
              onChange={e => {
                setCheckIn(e.target.value)
                if (e.target.value && (!checkOut || checkOut <= e.target.value)) setCheckOut(nextDay(e.target.value))
                resetQuote()
              }} />
          </label>
          <label>Check-out
            <input type="date" value={checkOut} min={checkIn ? nextDay(checkIn) : nextDay(hotelToday())} required
              onChange={e => { setCheckOut(e.target.value); resetQuote() }} />
          </label>
        </div>
        <label>Guests
          <input type="number" min="1" max={room.max_guests} step="1" required value={guests}
            onChange={e => { setGuests(e.target.value); resetQuote() }} />
        </label>
        <button type="submit" className="booking-button booking-outline">
          {busy === 'quote' ? 'Checking availability…' : 'Check availability'}
        </button>
      </fieldset>
    </form>
    {error && <p className="booking-alert" role="alert">{error}</p>}
    {quote && <div className="booking-quote" aria-live="polite">
      <p className={quote.available ? 'booking-available' : 'booking-unavailable'}>
        {quote.available ? 'Available for your dates' : 'Unavailable for your dates'}
      </p>
      <dl>
        <div><dt>Price per night</dt><dd>{money(quote.price_per_night)}</dd></div>
        <div><dt>Nights</dt><dd>{quote.nights}</dd></div>
        <div className="booking-total"><dt>Estimated total</dt><dd>{money(quote.total_price)}</dd></div>
      </dl>
      {quote.available && <>
        <p className="booking-note">Availability and price are checked again on submission. Your reservation will be pending approval.</p>
        {loading ? <p className="booking-note">Checking your account…</p> : !session ?
          <><Link to="/login" className="booking-button">Sign in to reserve</Link>
          <p className="booking-note">Return to Rooms after signing in to complete your reservation.</p></> : !profile ?
          <p className="booking-alert">Your profile could not be verified. Please sign in again.</p> :
          <button type="button" className="booking-button" disabled={busy !== null} onClick={() => void submitBooking()}>
            {busy === 'booking' ? 'Submitting…' : 'Request reservation'}
          </button>}
      </>}
    </div>}
  </div>
}
