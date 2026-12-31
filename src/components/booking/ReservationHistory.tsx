import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingError, formatDate, loadMyReservations, money } from '../../services/reservationService'
import type { Reservation } from '../../services/reservationService'
import './booking.css'

const statusLabel: Record<string, string> = {
  pending: 'Pending approval', confirmed: 'Confirmed', checked_in: 'Checked in',
  checked_out: 'Checked out', cancelled: 'Cancelled', rejected: 'Rejected'
}
const pageSize = 10

export default function ReservationHistory({ userId }: { userId: string }) {
  const [rows, setRows] = useState<Reservation[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await loadMyReservations(userId, page, pageSize)
        if (!active) return
        setRows(data.rows)
        setTotal(data.total)
      } catch (err) {
        if (active) setError(bookingError(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [userId, page, refresh])

  function changePage(next: number) {
    setLoading(true)
    setError('')
    setPage(next)
  }

  return <section className="booking-history" aria-label="My hotel reservations">
    <div className="booking-history-heading">
      <div><h2>My hotel reservations</h2><p>Track your requests and upcoming stays.</p></div>
      <button type="button" className="booking-button booking-outline" disabled={loading} onClick={() => {
        setLoading(true); setError(''); setRefresh(r => r + 1)
      }}>Refresh</button>
    </div>
    {loading ? <p role="status" className="booking-note">Loading reservations…</p> : error ?
      <p role="alert" className="booking-alert">{error}</p> : !rows.length ?
      <div className="booking-history-empty"><p>No reservations on this page.</p><Link to="/rooms" className="booking-button">Explore rooms</Link></div> :
      <div className="booking-history-list">
        {rows.map(reservation => {
          const room = Array.isArray(reservation.rooms) ? reservation.rooms[0] : reservation.rooms
          return <article key={reservation.id} className="booking-history-card">
            <div className="booking-history-top">
              <div><h3>{room?.name ?? 'Hotel room'}</h3><p>{room ? 'Room ' + room.room_number : 'Room details unavailable'}</p></div>
              <span className={'booking-state booking-state-' + reservation.status}>{statusLabel[reservation.status] ?? reservation.status}</span>
            </div>
            <dl className="booking-history-details">
              <div><dt>Check-in</dt><dd>{formatDate(reservation.check_in)}</dd></div>
              <div><dt>Check-out</dt><dd>{formatDate(reservation.check_out)}</dd></div>
              <div><dt>Guests</dt><dd>{reservation.guests}</dd></div>
              <div><dt>Total</dt><dd>{money(reservation.total_price)}</dd></div>
            </dl>
            <p className="booking-reference">Reference: {reservation.id}</p>
          </article>
        })}
      </div>}
    {!loading && !error && (total > pageSize || page > 0) &&
      <div className="booking-pager">
        <button type="button" className="booking-button booking-outline" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
        <span>Page {page + 1} of {Math.max(1, Math.ceil(total / pageSize))}</span>
        <button type="button" className="booking-button booking-outline" disabled={(page + 1) * pageSize >= total} onClick={() => changePage(page + 1)}>Next</button>
      </div>}
  </section>
}
