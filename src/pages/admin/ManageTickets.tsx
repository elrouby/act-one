import { useEffect, useRef, useState } from 'react'
import { Ticket, RefreshCw, Search, Ban } from 'lucide-react'
import { loadAdminTickets, cancelAdminTicket, one } from '../../services/adminTicketService'
import type { AdminTicket } from '../../services/adminTicketService'
import { rowLabel } from '../../services/hallService'
import { cairoDisplay } from '../../services/showService'
import { bookingError, money } from '../../services/reservationService'
import './admin.css'
import './tickets-admin.css'

const pageSize=12
const kindLabel=(kind:string|undefined)=>kind==='cinema'?'Cinema':kind==='theatre'?'Theatre':'Unknown venue'
function seatNames(ticket:AdminTicket){
  return (ticket.reserved_seats??[]).map(r=>{
    const s=one(r.seats)
    return s?rowLabel(s.row_number)+s.seat_number:'Seat '+r.seat_id.slice(0,8)
  })
}

export default function ManageTickets(){
  const [tickets,setTickets]=useState<AdminTicket[]>([])
  const [loading,setLoading]=useState(true)
  const [refresh,setRefresh]=useState(0)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [search,setSearch]=useState('')
  const [status,setStatus]=useState('')
  const [kind,setKind]=useState('')
  const [page,setPage]=useState(0)
  const [confirm,setConfirm]=useState<AdminTicket|null>(null)
  const [busy,setBusy]=useState(false)
  const confirmRef=useRef<HTMLElement>(null)

  useEffect(()=>{
    let active=true
    async function load(){
      try{const rows=await loadAdminTickets();if(active)setTickets(rows)}
      catch(err){if(active)setError(bookingError(err))}
      finally{if(active)setLoading(false)}
    }
    void load();return()=>{active=false}
  },[refresh])

  useEffect(()=>{
    if(confirm){confirmRef.current?.scrollIntoView({block:'center',behavior:'auto'});confirmRef.current?.focus({preventScroll:true})}
  },[confirm])

  function reload(){setLoading(true);setError('');setRefresh(r=>r+1)}
  async function cancel(){
    if(!confirm||busy||loading)return
    setBusy(true);setError('');setNotice('')
    try{
      const count=await cancelAdminTicket(confirm.id)
      setNotice('Reservation cancelled. '+count.toLocaleString()+' seat(s) released.')
      setConfirm(null);reload()
    }catch(err){setError(bookingError(err)+' Refresh the list before retrying if your connection was interrupted.');setConfirm(null)}
    finally{setBusy(false)}
  }

  const term=search.trim().toLowerCase()
  const filtered=tickets.filter(ticket=>{
    const customer=one(ticket.profiles), time=one(ticket.showtimes),show=one(time?.shows),hall=one(time?.halls)
    return (!status||ticket.status===status)&&(!kind||time?.kind===kind)&&(!term||
      [ticket.id,ticket.user_id,customer?.full_name,customer?.phone,show?.title,hall?.name,...seatNames(ticket)].some(v=>String(v??'').toLowerCase().includes(term)))
  })
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize))
  const currentPage=Math.min(page,pageCount-1)
  const visible=filtered.slice(currentPage*pageSize,(currentPage+1)*pageSize)
  const confirmed=tickets.filter(t=>t.status==='confirmed')
  const confirmedTotal=confirmed.reduce((sum,t)=>sum+Math.round(Number(t.total_price)*100),0)/100
  const unavailable=error&&!tickets.length
  return <div className="admin-content admin-tickets">
    <div className="admin-heading"><div><p className="admin-kicker">ENTERTAINMENT OPERATIONS</p><h1>Ticket reservations</h1><p>Review cinema and theatre bookings and release cancelled seats.</p></div>
      <button type="button" className="admin-button admin-secondary" disabled={loading||busy||!!confirm} onClick={()=>{setNotice('');reload()}}><RefreshCw size={17}/> {loading?'Loading…':'Refresh'}</button></div>
    {notice&&<p className="admin-success" role="status">{notice}</p>}
    {error&&<p className="admin-error" role="alert">{error}</p>}
    <div className="admin-metrics">
      <article className="admin-metric"><Ticket size={23}/><p>Confirmed reservations</p><strong>{loading?'…':unavailable?'—':confirmed.length.toLocaleString()}</strong></article>
      <article className="admin-metric"><Ban size={23}/><p>Cancelled reservations</p><strong>{loading?'…':unavailable?'—':tickets.filter(t=>t.status==='cancelled').length.toLocaleString()}</strong></article>
      <article className="admin-metric at-value"><p>Confirmed booking value</p><strong>{loading?'…':unavailable?'—':money(confirmedTotal)}</strong><small>Not payment revenue</small></article>
    </div>
    <section className="admin-panel">
      <div className="at-filters">
        <label className="admin-search"><Search size={18}/><input aria-label="Search ticket reservations" placeholder="Customer, show, seat or reference" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}}/></label>
        <select aria-label="Filter venue type" value={kind} onChange={e=>{setKind(e.target.value);setPage(0)}}><option value="">All venues</option><option value="cinema">Cinema</option><option value="theatre">Theatre</option></select>
        <select aria-label="Filter ticket status" value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option></select>
      </div>
      <p className="admin-small">{loading?'Loading tickets…':filtered.length.toLocaleString()+' matching reservation(s)'}</p>
    </section>
    {confirm&&<section ref={confirmRef} tabIndex={-1} className="admin-panel at-confirm">
      <h2>Cancel ticket reservation?</h2>
      <p>{one(one(confirm.showtimes)?.shows)?.title??'Show'} · {seatNames(confirm).join(', ')||'Reserved seats'}</p>
      <p>This will cancel the entire ticket reservation and release all its seats for this showtime.</p>
      <div className="at-actions"><button type="button" className="admin-button admin-secondary" disabled={busy} onClick={()=>setConfirm(null)}>Go back</button><button type="button" className="admin-button admin-danger" disabled={busy||loading} onClick={()=>void cancel()}>{busy?'Cancelling…':'Confirm cancellation'}</button></div>
    </section>}
    {loading?<div className="admin-empty" role="status">Loading ticket reservations…</div>:!visible.length?<div className="admin-empty"><Ticket size={35}/><h2>{error?'Unable to show bookings':'No matching tickets'}</h2><p>{error?'Refresh to try again.':'Customer ticket reservations will appear here.'}</p></div>:
      <div className="at-list">{visible.map(ticket=>{
        const customer=one(ticket.profiles),time=one(ticket.showtimes),show=one(time?.shows),hall=one(time?.halls)
        const seats=seatNames(ticket)
        const canCancel=ticket.status==='confirmed'&&!!time&&(time.status==='cancelled'||new Date(time.starts_at).getTime()>Date.now())
        return <article key={ticket.id} className="admin-panel at-card">
          <div className="at-card-head"><div><h2>{show?.title??'Entertainment booking'}</h2><p>{kindLabel(time?.kind)} · {hall?.name??'Hall unavailable'}</p></div><span className={'admin-status '+(ticket.status==='confirmed'?'admin-status-green':'admin-status-warning')}>{ticket.status==='confirmed'?'Confirmed':'Cancelled'}</span></div>
          <dl className="at-details"><div><dt>Customer</dt><dd>{customer?.full_name||'Customer name unavailable'}</dd></div><div><dt>Phone</dt><dd>{customer?.phone||'Not provided'}</dd></div><div><dt>Showtime (Cairo)</dt><dd>{time?cairoDisplay(time.starts_at):'Unavailable'}</dd></div><div><dt>Seats</dt><dd>{seats.join(', ')||'Seat details unavailable'}</dd></div><div><dt>Ticket count</dt><dd>{seats.length}</dd></div><div><dt>Total booking value</dt><dd className="at-money">{money(ticket.total_price)}</dd></div></dl>
          <p className="at-ref">Reference: {ticket.id}</p>
          <div className="at-actions">{ticket.status==='confirmed'?<button type="button" className="admin-button admin-danger" disabled={!canCancel||busy||!!confirm} onClick={()=>{setError('');setNotice('');setConfirm(ticket)}}><Ban size={16}/> Cancel reservation</button>:<span className="admin-small">Cancelled reservation · seats released</span>}</div>
          {ticket.status==='confirmed'&&!canCancel&&<p className="admin-small">Cancellation is unavailable after the show starts or when its details cannot be verified.</p>}
        </article>
      })}</div>}
    {!loading&&visible.length>0&&pageCount>1&&<div className="at-pager"><button className="admin-button admin-secondary" type="button" disabled={currentPage===0||!!confirm} onClick={()=>setPage(currentPage-1)}>Previous</button><span>Page {currentPage+1} of {pageCount}</span><button className="admin-button admin-secondary" type="button" disabled={currentPage>=pageCount-1||!!confirm} onClick={()=>setPage(currentPage+1)}>Next</button></div>}
  </div>
}
