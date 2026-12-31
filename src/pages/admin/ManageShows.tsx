import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RefreshCw, Film, CalendarDays, Pencil, Search, X } from 'lucide-react'
import { loadHalls } from '../../services/hallService'
import type { Hall, HallKind } from '../../services/hallService'
import { bookingError, money } from '../../services/reservationService'
import { cairoDisplay, cairoInput, cairoToIso, loadShows, loadShowtimes, saveShow, saveShowtime } from '../../services/showService'
import type { Show, Showtime } from '../../services/showService'
import { uploadPoster } from '../../services/posterService'
import PosterEditor from './PosterEditor'
import './admin.css'
import './shows-admin.css'

type ShowForm = {
  id: string | null; title: string; kind: HallKind; description: string; imageUrl: string;
  genre: string; duration: string; published: boolean
}
type TimeForm = {
  id: string | null; showId: string; hallId: string; startsAt: string; standard: string; vip: string; published: boolean
}
const kindLabel = (kind: HallKind) => kind === 'cinema' ? 'Cinema' : 'Theatre'
const showBlank = (): ShowForm => ({ id: null, title: '', kind: 'cinema', description: '', imageUrl: '', genre: '', duration: '120', published: false })
const validPrice = (v: string) => v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 99999999.99

export default function ManageShows() {
  const [shows, setShows] = useState<Show[]>([])
  const [times, setTimes] = useState<Showtime[]>([])
  const [halls, setHalls] = useState<Hall[]>([])
  const [tab, setTab] = useState<'shows' | 'times'>('shows')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState<ShowForm | null>(null)
  const [timeForm, setTimeForm] = useState<TimeForm | null>(null)
  const [posterFile, setPosterFile] = useState<File | null>(null)
  const formRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [a,b,c] = await Promise.all([loadShows(), loadShowtimes(), loadHalls()])
        if (active) { setShows(a); setTimes(b); setHalls(c) }
      } catch (err) {
        if (active) setError(bookingError(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [refresh])
  const open = showForm !== null || timeForm !== null
  useEffect(() => { if (open) formRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' }) }, [open])

  function reload() { setError(''); setLoading(true); setRefresh(r => r + 1) }
  function resetMessages() { setError(''); setNotice('') }
  function closeForm() { setShowForm(null); setTimeForm(null); setPosterFile(null); setError('') }
  function openShow(show?: Show) {
    resetMessages(); setTab('shows'); setTimeForm(null); setPosterFile(null)
    setShowForm(show ? { id: show.id, title: show.title, kind: show.kind, description: show.description ?? '',
      imageUrl: show.image_url ?? '', genre: show.genre ?? '', duration: String(show.duration_minutes), published: show.is_published } : showBlank())
  }
  function openTime(time?: Showtime, showId?: string) {
    resetMessages(); setTab('times'); setShowForm(null); setPosterFile(null)
    const target = showId ? shows.find(s => s.id === showId) : shows[0]
    setTimeForm(time ? {
      id: time.id, showId: time.show_id, hallId: time.hall_id, startsAt: cairoInput(time.starts_at),
      standard: String(time.standard_price), vip: String(time.vip_price), published: time.is_published
    } : { id: null, showId: target?.id ?? '', hallId: halls.find(h => h.is_active && h.kind === target?.kind)?.id ?? '',
      startsAt: '', standard: '150', vip: '250', published: false })
  }
  function showField<K extends keyof ShowForm>(key: K, value: ShowForm[K]) {
    setShowForm(old => old ? { ...old, [key]: value } : null)
  }
  function timeField<K extends keyof TimeForm>(key: K, value: TimeForm[K]) {
    setTimeForm(old => old ? { ...old, [key]: value } : null)
  }
  async function submitShow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!showForm || busy) return
    resetMessages()
    const duration = Number(showForm.duration)
    if (!showForm.title.trim() || !Number.isInteger(duration) || duration < 1 || duration > 2147483647) {
      setError('Enter a title and a positive whole-number duration.'); return
    }
    if (!posterFile && showForm.imageUrl.trim()) {
      try {
        const url = new URL(showForm.imageUrl.trim())
        if (url.protocol !== 'https:') throw new Error()
      } catch { setError('Use a valid HTTPS poster URL or leave it blank.'); return }
    }
    setBusy(true)
    try {
      let imageUrl = showForm.imageUrl.trim()
      if (posterFile) {
        imageUrl = await uploadPoster(posterFile)
        // Retain the new URL if saving the show fails, so a retry does not upload again.
        setShowForm(old => old ? { ...old, imageUrl } : null)
        setPosterFile(null)
      }
      await saveShow({ ...showForm, imageUrl, duration })
      closeForm(); setNotice('Show saved successfully.'); reload()
    } catch (err) { setError(bookingError(err)) } finally { setBusy(false) }
  }
  async function submitTime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!timeForm || busy) return
    resetMessages()
    if (!timeForm.showId || !timeForm.hallId || !validPrice(timeForm.standard) || !validPrice(timeForm.vip)) {
      setError('Choose a show and an active compatible hall, and enter valid prices.'); return
    }
    setBusy(true)
    try {
      const startsAt = cairoToIso(timeForm.startsAt)
      // Preserve the exact existing timestamp if the editable minute has not changed.
      const original = times.find(t => t.id === timeForm.id)
      const resolved = original && cairoInput(original.starts_at) === timeForm.startsAt ? original.starts_at : startsAt
      await saveShowtime({ ...timeForm, startsAt: resolved, standard: Number(timeForm.standard), vip: Number(timeForm.vip) })
      closeForm(); setNotice('Showtime saved successfully.'); reload()
    } catch (err) { setError(bookingError(err)) } finally { setBusy(false) }
  }

  const showForTime = shows.find(s => s.id === timeForm?.showId)
  const compatible = halls.filter(h => h.kind === showForTime?.kind && (h.is_active || h.id === timeForm?.hallId))
  let estimatedEnd = ''
  if (timeForm?.startsAt && showForTime) {
    try { estimatedEnd = cairoDisplay(new Date(new Date(cairoToIso(timeForm.startsAt)).getTime() + showForTime.duration_minutes * 60000).toISOString()) } catch { /* invalid local time */ }
  }
  const term = search.trim().toLowerCase()
  const filteredShows = shows.filter(s => (!filter || s.kind === filter) && (s.title + ' ' + (s.genre ?? '')).toLowerCase().includes(term))
  const filteredTimes = times.filter(t => (!filter || t.kind === filter) &&
    ((shows.find(s => s.id === t.show_id)?.title ?? '') + ' ' + (halls.find(h => h.id === t.hall_id)?.name ?? '')).toLowerCase().includes(term))

  return <div className="admin-content shows-admin">
    <div className="admin-heading"><div><p className="admin-kicker">ENTERTAINMENT OPERATIONS</p><h1>Shows &amp; showtimes</h1><p>Manage movies, performances, schedules and ticket prices.</p></div>
      <div className="show-actions">
        <button type="button" className="admin-button admin-secondary" disabled={loading || busy} onClick={() => { setNotice(''); reload() }}><RefreshCw size={17} /> Refresh</button>
        <button type="button" className="admin-button" disabled={loading || open || busy} onClick={() => tab === 'shows' ? openShow() : openTime()}><Plus size={17} /> {tab === 'shows' ? 'Add show' : 'Schedule show'}</button>
      </div>
    </div>
    {notice && <p className="admin-success" role="status">{notice}</p>}
    {!open && error && <p className="admin-error" role="alert">{error}</p>}
    <div className="show-tabs" aria-label="Entertainment management">
      <button type="button" aria-pressed={tab === 'shows'} disabled={busy || open} onClick={() => {setTab('shows'); setSearch(''); setFilter('')}}><Film size={17}/> Movies &amp; performances</button>
      <button type="button" aria-pressed={tab === 'times'} disabled={busy || open} onClick={() => {setTab('times'); setSearch(''); setFilter('')}}><CalendarDays size={17}/> Showtimes</button>
    </div>

    {showForm && <section ref={formRef} className="admin-panel show-form">
      <div className="admin-panel-title"><div><h2>{showForm.id ? 'Edit show' : 'Add movie or performance'}</h2><p>Create a programme entry before scheduling it.</p></div><button type="button" className="admin-icon-button" aria-label="Close" disabled={busy} onClick={closeForm}><X size={19}/></button></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <form onSubmit={submitShow}>
        <fieldset disabled={busy} className="show-fieldset"><div className="admin-form-grid">
          <label>Title<input required value={showForm.title} onChange={e => showField('title',e.target.value)} /></label>
          <label>Show type<select value={showForm.kind} onChange={e => showField('kind', e.target.value as HallKind)}><option value="cinema">Cinema movie</option><option value="theatre">Theatre performance</option></select></label>
          <label>Genre<input value={showForm.genre} onChange={e => showField('genre',e.target.value)} placeholder="Drama, comedy…" /></label>
          <label>Duration (minutes)<input type="number" min="1" step="1" required value={showForm.duration} onChange={e => showField('duration',e.target.value)}/></label>
          <label className="admin-form-wide">Description<textarea rows={4} value={showForm.description} onChange={e => showField('description',e.target.value)}/></label>
          <PosterEditor url={showForm.imageUrl} file={posterFile} onUrl={value=>showField('imageUrl',value)} onFile={setPosterFile} onError={setError}/>
          <label className="admin-checkbox admin-form-wide"><input type="checkbox" checked={showForm.published} onChange={e => showField('published',e.target.checked)}/> Publish show</label>
        </div>
        {showForm.id && <p className="admin-small">Type and duration are locked once showtimes exist.</p>}
        <div className="admin-form-actions"><button className="admin-button admin-secondary" type="button" onClick={closeForm}>Cancel</button><button className="admin-button" type="submit">{busy?'Saving…':'Save show'}</button></div></fieldset>
      </form>
    </section>}

    {timeForm && <section ref={formRef} className="admin-panel show-form">
      <div className="admin-panel-title"><div><h2>{timeForm.id ? 'Edit showtime' : 'Schedule showtime'}</h2><p>All times use Africa/Cairo time, even on devices abroad.</p></div><button type="button" className="admin-icon-button" aria-label="Close" disabled={busy} onClick={closeForm}><X size={19}/></button></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {!shows.length && <p className="admin-small">Add a movie or performance first.</p>}
      <form onSubmit={submitTime}><fieldset disabled={busy} className="show-fieldset"><div className="admin-form-grid">
        <label>Movie or performance<select required value={timeForm.showId} onChange={e => {
          const show = shows.find(s => s.id === e.target.value)
          setTimeForm(old => old ? { ...old, showId: e.target.value, hallId: halls.find(h => h.is_active && h.kind === show?.kind)?.id ?? '' } : null)
        }}><option value="">Choose show</option>{shows.map(s => <option key={s.id} value={s.id}>{s.title} ({kindLabel(s.kind)}){s.is_published?'':' — Draft'}</option>)}</select></label>
        <label>Compatible hall<select required value={timeForm.hallId} onChange={e => timeField('hallId',e.target.value)}><option value="">Choose hall</option>{compatible.map(h => <option key={h.id} value={h.id} disabled={!h.is_active}>{h.name}{h.is_active?'':' — Inactive'}</option>)}</select></label>
        <label>Start date and time (Cairo)<input type="datetime-local" required value={timeForm.startsAt} onChange={e => timeField('startsAt',e.target.value)}/></label>
        <div className="show-end"><span>Calculated end time</span><strong>{estimatedEnd || 'Choose date and time'}</strong></div>
        <label>Standard ticket (EGP)<input type="number" min="0" max="99999999.99" step=".01" required value={timeForm.standard} onChange={e => timeField('standard',e.target.value)}/></label>
        <label>VIP ticket (EGP)<input type="number" min="0" max="99999999.99" step=".01" required value={timeForm.vip} onChange={e => timeField('vip',e.target.value)}/></label>
        <label className="admin-checkbox admin-form-wide"><input type="checkbox" checked={timeForm.published} onChange={e => timeField('published',e.target.checked)}/> Publish showtime</label>
      </div>
      {showForTime && !compatible.some(h => h.is_active) && <p className="admin-small">No active matching hall. <Link className="show-text-link" to="/admin/halls">Configure halls</Link>.</p>}
      {timeForm.published && showForTime && !showForTime.is_published && <p className="admin-small">The show is a draft. Publish it as well before customers can book.</p>}
      {timeForm.id && <p className="admin-small">Time, hall, show and prices cannot change after reservations exist.</p>}
      <div className="admin-form-actions"><button type="button" className="admin-button admin-secondary" onClick={closeForm}>Cancel</button><button type="submit" className="admin-button" disabled={!shows.length || !compatible.some(h => h.is_active)}>{busy?'Saving…':'Save showtime'}</button></div></fieldset></form>
    </section>}

    <section className="admin-panel">
      <div className="admin-room-tools">
        <label className="admin-search"><Search size={18}/><input value={search} aria-label="Search shows or showtimes" placeholder={tab==='shows'?'Search titles or genres':'Search titles or hall names'} onChange={e=>setSearch(e.target.value)}/></label>
        <select aria-label="Filter by type" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All types</option><option value="cinema">Cinema</option><option value="theatre">Theatre</option></select>
      </div>
      {loading ? <p className="admin-small" role="status">Loading entertainment programme…</p> :
      tab === 'shows' ? !filteredShows.length ? <div className="admin-empty"><Film size={30}/><h2>No shows found</h2><p>Add a movie or theatre performance.</p></div> :
        <div className="show-list">{filteredShows.map(s=><article className="admin-room-card show-card" key={s.id}>
          {s.image_url ? <img className="show-poster" src={s.image_url} alt={s.title + ' poster'} loading="lazy" /> : <div className="show-poster-placeholder"><Film size={31}/></div>}
          <div className="show-card-body"><div className="show-card-labels"><span>{kindLabel(s.kind)}</span><span className={'admin-status '+(s.is_published?'admin-status-green':'admin-status-warning')}>{s.is_published?'Published':'Draft'}</span></div>
          <h3>{s.title}</h3><p className="admin-small">{s.duration_minutes} min {s.genre?' · '+s.genre:''}</p>{s.description && <p className="show-description">{s.description}</p>}
          <div className="show-card-actions"><button type="button" className="admin-button admin-secondary" disabled={open || busy} onClick={()=>openShow(s)}><Pencil size={16}/> Edit</button><button type="button" className="admin-button" disabled={open || busy} onClick={()=>openTime(undefined,s.id)}><CalendarDays size={16}/> Schedule</button></div></div>
        </article>)}</div> :
      !filteredTimes.length ? <div className="admin-empty"><CalendarDays size={30}/><h2>No showtimes found</h2><p>Schedule a show in one of your halls.</p></div> :
        <div className="showtime-list">{filteredTimes.map(t=><article className="admin-room-card showtime-card" key={t.id}>
          <div className="showtime-heading"><div><h3>{shows.find(s=>s.id===t.show_id)?.title??'Show'}</h3><p className="admin-small">{halls.find(h=>h.id===t.hall_id)?.name??'Hall'} · {kindLabel(t.kind)}</p></div><span className={'admin-status '+(t.is_published?'admin-status-green':'admin-status-warning')}>{t.is_published?'Published':'Draft'} · {t.status}</span></div>
          <dl className="showtime-details"><div><dt>Starts (Cairo)</dt><dd>{cairoDisplay(t.starts_at)}</dd></div><div><dt>Ends (Cairo)</dt><dd>{cairoDisplay(t.ends_at)}</dd></div><div><dt>Standard</dt><dd>{money(t.standard_price)}</dd></div><div><dt>VIP</dt><dd>{money(t.vip_price)}</dd></div></dl>
          <button className="admin-button admin-secondary" type="button" disabled={open||busy||t.status!=='scheduled'} onClick={()=>openTime(t)}><Pencil size={16}/> Edit showtime</button>
        </article>)}</div>}
    </section>
  </div>
}
