import { useEffect, useRef, useState } from 'react'
import { CalendarDays, RefreshCw, Search, Check, X, LogIn, LogOut, Ban } from 'lucide-react'
import { bookingError, formatDate, hotelToday, money } from '../../services/reservationService'
import { firstRelation, loadAdminReservations, updateAdminReservation } from '../../services/adminReservationService'
import type { AdminReservation, ReservationStatus } from '../../services/adminReservationService'
import './admin.css'
import './reservations-admin.css'

const statuses: { value: ReservationStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'checked_in', label: 'Checked in' },
  { value: 'checked_out', label: 'Checked out' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Rejected' }
]

const actions = {
  confirmed: { label: 'Confirm', verb: 'confirm', icon: Check },
  rejected: { label: 'Reject', verb: 'reject', icon: X },
  cancelled: { label: 'Cancel', verb: 'cancel', icon: Ban },
  checked_in: { label: 'Check in', verb: 'check in', icon: LogIn },
  checked_out: { label: 'Check out', verb: 'check out', icon: LogOut }
}

type ActionStatus = keyof typeof actions
const transitions: Record<ReservationStatus, ActionStatus[]> = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['checked_in', 'cancelled'],
  checked_in: ['checked_out'],
  checked_out: [],
  cancelled: [],
  rejected: []
}
const pageSize = 12

function statusLabel(status: ReservationStatus) {
  return statuses.find(item => item.value === status)?.label ?? status
}

export default function ManageReservations() {
  const [rows, setRows] = useState<AdminReservation[]>([])
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<{ reservation: AdminReservation; status: ActionStatus } | null>(null)

  const confirmPanel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (confirmation) {
      confirmPanel.current?.scrollIntoView({ block: 'center', behavior: 'auto' })
      confirmPanel.current?.focus({ preventScroll: true })
    }
  }, [confirmation])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await loadAdminReservations()
        if (active) setRows(data)
      } catch (err) {
        if (active) setError(bookingError(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [refresh])

  function reload() {
    setLoading(true)
    setError('')
    setRefresh(value => value + 1)
  }

  async function performAction() {
    if (!confirmation || busy || loading) return
    const { reservation, status } = confirmation
    setBusy(reservation.id)
    setNotice('')
    setError('')
    try {
      await updateAdminReservation(reservation.id, status)
      setNotice('Reservation updated to ' + statusLabel(status).toLowerCase() + '.')
      setConfirmation(null)
      reload()
    } catch (err) {
      setError(bookingError(err) + ' Refresh the list before retrying if the connection was interrupted.')
      setConfirmation(null)
    } finally {
      setBusy(null)
    }
  }

  const filtered = rows.filter(row => {
    const customer = firstRelation(row.profiles)
    const room = firstRelation(row.rooms)
    const term = search.trim().toLowerCase()
    return (!statusFilter || row.status === statusFilter) &&
      (!term || [row.id, row.user_id, row.room_id, customer?.full_name, customer?.phone, room?.name, room?.room_number]
        .some(value => String(value ?? '').toLowerCase().includes(term)))
  })
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize)
  const today = hotelToday()

  return <div className="admin-content admin-reservation-page">
    <div className="admin-heading">
      <div>
        <p className="admin-kicker">HOTEL OPERATIONS</p>
        <h1>Reservations</h1>
        <p>Review requests and manage guest arrivals and departures.</p>
      </div>
      <button type="button" className="admin-button admin-secondary" disabled={loading || busy !== null}
        onClick={() => { setNotice(''); reload() }}><RefreshCw size={17} /> {loading ? 'Loading…' : 'Refresh'}</button>
    </div>

    {notice && <p className="admin-success" role="status">{notice}</p>}
    {error && <p className="admin-error" role="alert">{error}</p>}

    <div className="ar-stats">
      {statuses.map(status => <button type="button" key={status.value}
        aria-pressed={statusFilter === status.value}
        disabled={loading || busy !== null}
        className="ar-stat"
        onClick={() => { setStatusFilter(old => old === status.value ? '' : status.value); setPage(0) }}>
        <span>{status.label}</span>
        <strong>{loading ? '…' : error && !rows.length ? '—' : rows.filter(row => row.status === status.value).length.toLocaleString()}</strong>
      </button>)}
    </div>

    <section className="admin-panel ar-tools">
      <div className="admin-room-tools">
        <label className="admin-search"><Search size={18} />
          <input aria-label="Search reservations" placeholder="Search name, room, phone or reference"
            value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} />
        </label>
        <select aria-label="Filter reservation status" value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(0) }}>
          <option value="">All statuses</option>
          {statuses.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select>
      </div>
      <p className="admin-small">{loading ? 'Loading reservations…' : filtered.length.toLocaleString() + ' matching reservation(s)'}</p>
    </section>

    {confirmation && <section ref={confirmPanel} tabIndex={-1} className="admin-panel ar-confirm" role="group" aria-label="Confirm reservation action">
      <h2>{actions[confirmation.status].label} reservation?</h2>
      <p>Room {firstRelation(confirmation.reservation.rooms)?.room_number ?? '—'} · {formatDate(confirmation.reservation.check_in)} – {formatDate(confirmation.reservation.check_out)}</p>
      <p>Confirm that you want to {actions[confirmation.status].verb} this reservation.</p>
      <div className="ar-actions">
        <button type="button" className="admin-button admin-secondary" disabled={busy !== null} onClick={() => setConfirmation(null)}>Go back</button>
        <button type="button" className="admin-button" disabled={busy !== null || loading} onClick={() => void performAction()}>
          {busy ? 'Updating…' : 'Confirm action'}
        </button>
      </div>
    </section>}

    {loading ? <div className="admin-empty" role="status">Loading hotel reservations…</div> :
      !visible.length ? <div className="admin-empty">
        <CalendarDays size={34} />
        <h2>{error ? 'Unable to show reservations' : 'No reservations found'}</h2>
        <p>{error ? 'Refresh to try again.' : 'New requests from your customers will appear here.'}</p>
      </div> :
      <div className="ar-list">
        {visible.map(row => {
          const customer = firstRelation(row.profiles)
          const room = firstRelation(row.rooms)
          const canCheckIn = today >= row.check_in && today < row.check_out
          return <article className="admin-panel ar-card" key={row.id}>
            <div className="ar-card-heading">
              <div><h2>{customer?.full_name || 'Customer'}</h2><p>{customer?.phone || 'Phone not provided'}</p></div>
              <span className={'ar-status ar-status-' + row.status}>{statusLabel(row.status)}</span>
            </div>
            <dl className="ar-details">
              <div><dt>Hotel room</dt><dd>{room ? room.name + ' · ' + room.room_number : 'Room information unavailable'}</dd></div>
              <div><dt>Check-in</dt><dd>{formatDate(row.check_in)}</dd></div>
              <div><dt>Check-out</dt><dd>{formatDate(row.check_out)}</dd></div>
              <div><dt>Guests</dt><dd>{row.guests}</dd></div>
              <div><dt>Total booking value</dt><dd className="ar-money">{money(row.total_price)}</dd></div>
              <div><dt>Booked on</dt><dd>{formatDate(row.created_at)}</dd></div>
            </dl>
            <p className="ar-reference">Reference: {row.id}</p>
            <div className="ar-actions">
              {(transitions[row.status] ?? []).map(status => {
                const Icon = actions[status].icon
                const outsideDates = status === 'checked_in' && !canCheckIn
                return <button type="button" key={status}
                  className={'admin-button ' + (status === 'rejected' || status === 'cancelled' ? 'admin-danger' : status === 'confirmed' ? '' : 'admin-secondary')}
                  disabled={busy !== null || confirmation !== null || outsideDates}
                  title={outsideDates ? 'Check-in is available during the booked stay' : undefined}
                  onClick={() => { setConfirmation({ reservation: row, status }); setNotice(''); setError('') }}>
                  <Icon size={16} /> {actions[status].label}
                </button>
              })}
              {!transitions[row.status]?.length && <span className="admin-small">No further actions.</span>}
            </div>
            {row.status === 'confirmed' && !canCheckIn && <p className="admin-small">Check-in is available only during the reserved dates.</p>}
          </article>
        })}
      </div>}

    {!loading && visible.length > 0 && pageCount > 1 && <div className="ar-pager">
      <button type="button" className="admin-button admin-secondary" disabled={currentPage === 0 || busy !== null || confirmation !== null}
        onClick={() => setPage(currentPage - 1)}>Previous</button>
      <span>Page {currentPage + 1} of {pageCount}</span>
      <button type="button" className="admin-button admin-secondary" disabled={currentPage >= pageCount - 1 || busy !== null || confirmation !== null}
        onClick={() => setPage(currentPage + 1)}>Next</button>
    </div>}
  </div>
}
