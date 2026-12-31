import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, Armchair, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { rowLabel } from '../../services/hallService'
import { cairoDisplay } from '../../services/showService'
import { bookingError, money } from '../../services/reservationService'
import { bookSeats, loadSeatPage } from '../../services/ticketService'
import type { PublicShowtime, Seat, TicketReceipt } from '../../services/ticketService'
import './tickets.css'

const rowsPerPage = 16
const columnsPerPage = 20
const seatLabel = (seat: Seat) => rowLabel(seat.row_number) + seat.seat_number

export default function SeatPicker({ entry }: { entry: PublicShowtime }) {
  const { session, profile, loading: authLoading } = useAuth()
  const [rowPage, setRowPage] = useState(0)
  const [colPage, setColPage] = useState(0)
  const [seats, setSeats] = useState<Seat[]>([])
  const [selected, setSelected] = useState<Seat[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [bookingErrorText, setBookingErrorText] = useState('')
  const [receipt, setReceipt] = useState<TicketReceipt | null>(null)
  const [receiptSeats, setReceiptSeats] = useState<string[]>([])
  const rowFrom = rowPage * rowsPerPage + 1
  const colFrom = colPage * columnsPerPage + 1
  const rowTo = Math.min(entry.hall.row_count, rowFrom + rowsPerPage - 1)
  const colTo = Math.min(entry.hall.seats_per_row, colFrom + columnsPerPage - 1)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await loadSeatPage(entry.time.id, rowFrom, rowTo, colFrom, colTo)
        if (!active) return
        setSeats(data)
        const byId = new Map(data.map(s => [s.seat_id, s]))
        setSelected(old => old.flatMap(s => {
          const current = byId.get(s.seat_id)
          if (current) return current.is_enabled && !current.is_occupied ? [current] : []
          // If a seat within this page disappeared, drop it.
          const inPage = s.row_number >= rowFrom && s.row_number <= rowTo && s.seat_number >= colFrom && s.seat_number <= colTo
          return inPage ? [] : [s]
        }))
      } catch (err) {
        if (active) { setSeats([]); setError(bookingError(err)) }
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [entry.time.id, rowFrom, rowTo, colFrom, colTo, refresh])

  function refreshPage() {
    setLoading(true); setError(''); setRefresh(r => r + 1)
  }
  function movePage(axis: 'row' | 'col', next: number) {
    setLoading(true); setError('')
    if (axis === 'row') setRowPage(next)
    else setColPage(next)
  }
  function choose(seat: Seat) {
    if (loading || busy || !seat.is_enabled || seat.is_occupied) return
    setBookingErrorText('')
    setSelected(old => old.some(s => s.seat_id === seat.seat_id) ? old.filter(s => s.seat_id !== seat.seat_id) : [...old, seat])
  }
  const selectedIds = new Set(selected.map(s => s.seat_id))
  const total = selected.reduce((sum, s) => sum + Math.round(Number(s.unit_price) * 100), 0) / 100
  const seatGrid = new Map(seats.map(s => [s.row_number + ':' + s.seat_number, s]))

  async function submit() {
    if (!session || !profile || !selected.length || loading || busy || error) return
    setBusy(true); setBookingErrorText('')
    try {
      const result = await bookSeats(entry.time.id, selected.map(s => s.seat_id), total)
      setReceiptSeats(selected.map(seatLabel))
      setReceipt(result)
      setSelected([])
    } catch (err) {
      setBookingErrorText(bookingError(err) + ' If the connection was interrupted, check your ticket history before retrying.')
      refreshPage()
    } finally { setBusy(false) }
  }

  if (receipt) return <section className="ticket-panel ticket-success" role="status">
    <CheckCircle2 size={34}/>
    <h2>Tickets confirmed</h2>
    <p>{entry.show.title} · {cairoDisplay(entry.time.starts_at)} (Cairo)</p>
    <p>Seats: {receiptSeats.join(', ')}</p>
    <strong>{money(receipt.total_price)}</strong>
    <p className="ticket-note">Reference: {receipt.reservation_id}</p>
    <Link className="booking-button" to="/profile">View my tickets</Link>
    <button type="button" className="booking-button booking-outline" onClick={()=>{setReceipt(null);setBookingErrorText('');refreshPage()}}>Reserve more seats</button>
  </section>

  return <section className="ticket-panel ticket-picker" aria-label="Select seats" data-html2canvas-ignore="true">
    <div className="ticket-panel-head"><div><h2>Choose your seats</h2><p>{entry.hall.name} · {cairoDisplay(entry.time.starts_at)} (Cairo)</p></div>
      <button className="booking-button booking-outline" type="button" disabled={loading||busy} onClick={()=>{setBookingErrorText('');refreshPage()}}><RefreshCw size={16}/> Refresh seats</button>
    </div>
    <div className="ticket-legend">
      {([['available','Standard'],['vip','VIP'],['selected','Selected'],['occupied','Occupied'],['disabled','Unavailable']] as const).map(([color,label])=><span key={color}><i className={'ticket-dot ticket-'+color}/>{label}</span>)}
    </div>
    <p className="ticket-note">Rows {rowLabel(rowFrom)}–{rowLabel(rowTo)} · seats {colFrom}–{colTo}. Scroll across the seating map on smaller screens.</p>
    <div className="ticket-page-buttons">
      {entry.hall.row_count > rowsPerPage && <div><button className="booking-button booking-outline" type="button" disabled={loading||busy||rowPage===0} onClick={()=>movePage('row',rowPage-1)}>Previous rows</button><button className="booking-button booking-outline" type="button" disabled={loading||busy||rowTo>=entry.hall.row_count} onClick={()=>movePage('row',rowPage+1)}>Next rows</button></div>}
      {entry.hall.seats_per_row > columnsPerPage && <div><button className="booking-button booking-outline" type="button" disabled={loading||busy||colPage===0} onClick={()=>movePage('col',colPage-1)}>Previous columns</button><button className="booking-button booking-outline" type="button" disabled={loading||busy||colTo>=entry.hall.seats_per_row} onClick={()=>movePage('col',colPage+1)}>Next columns</button></div>}
    </div>
    {bookingErrorText && <p className="booking-alert" role="alert">{bookingErrorText}</p>}
    {error && <p className="booking-alert" role="alert">{error}</p>}
    {loading ? <p className="ticket-note" role="status">Loading live seats…</p> : !error && <div className="ticket-map-scroll" tabIndex={0} role="region" aria-label="Seating map">
      <div className="ticket-map-inner">
        <div className="ticket-screen">{entry.show.kind==='cinema'?'SCREEN':'STAGE'}</div>
        <div className="ticket-seat-grid">
          {Array.from({length:rowTo-rowFrom+1},(_,ri)=><div className="ticket-row" key={rowFrom+ri}>
            <span className="ticket-row-label">{rowLabel(rowFrom+ri)}</span>
            {Array.from({length:colTo-colFrom+1},(_,ci)=>{
              const row=rowFrom+ri, col=colFrom+ci
              const seat=seatGrid.get(row+':'+col)
              if (!seat) return <span key={col} className="ticket-seat ticket-disabled" aria-hidden="true">—</span>
              const state = !seat.is_enabled?'disabled':seat.is_occupied?'occupied':selectedIds.has(seat.seat_id)?'selected':seat.seat_type==='vip'?'vip':'available'
              return <button key={col} type="button" className={'ticket-seat ticket-'+state}
                disabled={busy||state==='occupied'||state==='disabled'} aria-pressed={selectedIds.has(seat.seat_id)}
                aria-label={seatLabel(seat)+', '+state+', '+money(seat.unit_price)} title={seatLabel(seat)+' · '+money(seat.unit_price)}
                onClick={()=>choose(seat)}>
                <Armchair size={16}/><span>{col}</span>
              </button>
            })}
          </div>)}
        </div>
      </div>
    </div>}
    <div className="ticket-summary">
      <div><h3>Selected seats ({selected.length})</h3>
        {selected.length ? <div className="ticket-selected-list">{selected.map(s=><button type="button" key={s.seat_id} disabled={busy} onClick={()=>setSelected(old=>old.filter(v=>v.seat_id!==s.seat_id))} aria-label={'Remove seat '+seatLabel(s)}>{seatLabel(s)} ×</button>)}</div> : <p className="ticket-note">Choose available seats on the map.</p>}
      </div>
      <div className="ticket-cost"><span>Total ticket price</span><strong>{money(total)}</strong></div>
    </div>
    {authLoading ? <p className="ticket-note">Checking account…</p> : !session ? <><Link to="/login" className="booking-button">Sign in to reserve</Link><p className="ticket-note">Return to the show after signing in. Seat selections are not held until confirmation.</p></> :
      !profile ? <p className="booking-alert">Your account could not be verified. Sign in again.</p> :
      <button type="button" className="booking-button" disabled={!selected.length||loading||busy||!!error} onClick={()=>void submit()}>{busy?'Booking seats…':'Confirm ticket reservation'}</button>}
    <p className="ticket-note">No online payment required. Seats are secured only when your reservation is confirmed.</p>
  </section>
}
