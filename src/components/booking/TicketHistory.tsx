import { useEffect,useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingError,money } from '../../services/reservationService'
import { rowLabel } from '../../services/hallService'
import { cairoDisplay } from '../../services/showService'
import { loadMyTickets,relationOne } from '../../services/ticketService'
import type { TicketReservation } from '../../services/ticketService'
import './booking.css'
import './tickets.css'

export default function TicketHistory({userId}:{userId:string}){
  const [rows,setRows]=useState<TicketReservation[]>([])
  const [total,setTotal]=useState(0)
  const [page,setPage]=useState(0)
  const [refresh,setRefresh]=useState(0)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    async function load(){
      try{const result=await loadMyTickets(userId,page);if(active){setRows(result.rows);setTotal(result.count)}}
      catch(err){if(active)setError(bookingError(err))}
      finally{if(active)setLoading(false)}
    }
    void load();return()=>{active=false}
  },[userId,page,refresh])
  function navigate(next:number){setLoading(true);setError('');setPage(next)}
  return <section className="booking-history" aria-label="My tickets">
    <div className="booking-history-heading"><div><h2>My cinema &amp; theatre tickets</h2><p>View seat reservations and booking references.</p></div>
      <button className="booking-button booking-outline" type="button" disabled={loading} onClick={()=>{setLoading(true);setError('');setRefresh(r=>r+1)}}>Refresh</button>
    </div>
    {loading?<p className="booking-note" role="status">Loading tickets…</p>:error?<p className="booking-alert" role="alert">{error}</p>:!rows.length?
      <div className="booking-history-empty"><p>No tickets on this page.</p><Link to="/cinema" className="booking-button booking-outline">Explore cinema</Link> <Link to="/theatre" className="booking-button booking-outline">Explore theatre</Link></div>:
      <div className="booking-history-list">{rows.map(t=>{
        const time=relationOne(t.showtimes),show=relationOne(time?.shows),hall=relationOne(time?.halls)
        const seatNames=(t.reserved_seats??[]).map(r=>{const s=relationOne(r.seats);return s?rowLabel(s.row_number)+s.seat_number:'Seat '+r.seat_id.slice(0,8)})
        return <article key={t.id} className="booking-history-card"><div className="booking-history-top"><div><h3>{show?.title??'Entertainment ticket'}</h3><p>{hall?.name??'Hall details unavailable'}</p></div><span className={'booking-state booking-state-'+t.status}>{t.status==='confirmed'?'Confirmed':'Cancelled'}</span></div>
          <dl className="booking-history-details"><div><dt>Showtime (Cairo)</dt><dd>{time?cairoDisplay(time.starts_at):'Unavailable'}</dd></div><div><dt>Seats</dt><dd>{seatNames.join(', ')||'Unavailable'}</dd></div><div><dt>Tickets</dt><dd>{seatNames.length}</dd></div><div><dt>Total</dt><dd>{money(t.total_price)}</dd></div></dl>
          <p className="booking-reference">Reference: {t.id}</p></article>
      })}</div>}
    {!loading&&!error&&(total>10||page>0)&&<div className="booking-pager"><button type="button" className="booking-button booking-outline" disabled={page===0} onClick={()=>navigate(page-1)}>Previous</button><span>Page {page+1} of {Math.max(1,Math.ceil(total/10))}</span><button type="button" className="booking-button booking-outline" disabled={(page+1)*10>=total} onClick={()=>navigate(page+1)}>Next</button></div>}
  </section>
}
