import { useEffect, useRef, useState } from 'react'
import { Film, Theater, CalendarDays, RefreshCw, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { bookingError, money } from '../../services/reservationService'
import { cairoDisplay } from '../../services/showService'
import type { HallKind } from '../../services/hallService'
import { loadProgramme } from '../../services/ticketService'
import type { PublicShowtime } from '../../services/ticketService'
import SeatPicker from '../../components/booking/SeatPicker'
import '../../components/booking/booking.css'
import '../../components/booking/tickets.css'

export default function Entertainment({ kind }: { kind: HallKind }) {
  const [entries,setEntries]=useState<PublicShowtime[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [search,setSearch]=useState('')
  const [refresh,setRefresh]=useState(0)
  const [activeTime,setActiveTime]=useState<string|null>(null)
  const pickerRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    let active=true
    async function load() {
      try { const data=await loadProgramme(kind); if(active) setEntries(data) }
      catch(err){if(active)setError(bookingError(err))}
      finally{if(active)setLoading(false)}
    }
    void load(); return()=>{active=false}
  },[kind,refresh])
  useEffect(()=>{if(activeTime)pickerRef.current?.scrollIntoView({block:'start',behavior:'auto'})},[activeTime])
  const grouped = new Map<string,PublicShowtime[]>()
  for(const entry of entries){
    const term=search.trim().toLowerCase()
    if(term && !(entry.show.title+' '+(entry.show.genre??'')).toLowerCase().includes(term))continue
    const group=grouped.get(entry.show.id)??[]
    group.push(entry); grouped.set(entry.show.id,group)
  }
  const activeEntry=entries.find(e=>e.time.id===activeTime)
  const Icon=kind==='cinema'?Film:Theater
  return <section className="entertainment-page">
    <header className="entertainment-heading">
      <Icon size={34}/>
      <h1>{kind==='cinema'?'ACT ONE Cinema':'ACT ONE Theatre'}</h1>
      <p>{kind==='cinema'?'Discover the films showing at ACT ONE.':'Discover live performances at ACT ONE.'}</p>
      <Link className="entertainment-crosslink" to={kind==='cinema'?'/theatre':'/cinema'}>Explore {kind==='cinema'?'theatre':'cinema'}</Link>
    </header>
    <div className="entertainment-tools">
      <label><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={kind==='cinema'?'Search movies':'Search performances'} aria-label="Search shows"/></label>
      <button type="button" className="booking-button booking-outline" disabled={loading} onClick={()=>{setLoading(true);setError('');setRefresh(x=>x+1)}}><RefreshCw size={16}/> Refresh programme</button>
    </div>
    {error&&<p className="booking-alert" role="alert">{error}</p>}
    {loading?<p className="ticket-note" role="status">Loading upcoming shows…</p>:!grouped.size?<div className="entertainment-empty"><Icon size={34}/><h2>{error?'Programme unavailable':'No upcoming shows'}</h2><p>{error?'Refresh to try again.':'Check again when new showtimes are published.'}</p></div>:
    <div className="entertainment-grid">
      {[...grouped.values()].map(group=>{
        const {show}=group[0]
        return <article key={show.id} className="entertainment-card">
          {show.image_url?<img src={show.image_url} alt={show.title+' poster'} className="entertainment-poster" loading="lazy"/>:<div className="entertainment-poster-placeholder"><Icon size={45}/></div>}
          <div className="entertainment-card-body"><p className="ticket-note">{show.genre||kindLabel(kind)} · {show.duration_minutes} min</p><h2>{show.title}</h2>{show.description&&<p className="entertainment-description">{show.description}</p>}
            <h3><CalendarDays size={16}/> Upcoming showtimes</h3>
            <div className="entertainment-time-list">{group.map(entry=><button key={entry.time.id} type="button" aria-pressed={activeTime===entry.time.id} className="entertainment-time" onClick={()=>setActiveTime(entry.time.id)}>
              <span><strong>{cairoDisplay(entry.time.starts_at)} (Cairo)</strong><small>{entry.hall.name}</small></span>
              <span>{money(entry.time.standard_price)}</span>
            </button>)}</div>
          </div>
        </article>
      })}
    </div>}
    {activeEntry && <div className="entertainment-picker-area" ref={pickerRef}>
      <div className="ticket-panel-head"><h2>{activeEntry.show.title}</h2><button type="button" className="booking-button booking-outline" onClick={()=>setActiveTime(null)}>Close seat map</button></div>
      <SeatPicker key={activeEntry.time.id} entry={activeEntry}/>
    </div>}
  </section>
}
function kindLabel(kind:HallKind){return kind==='cinema'?'Movie':'Performance'}
