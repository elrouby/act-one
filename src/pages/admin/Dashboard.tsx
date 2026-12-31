import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BedDouble, Users, CalendarDays, Film, Theater, Ticket, Plus, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { loadRoomTypes } from '../../services/roomService'
import './admin.css'
import './analytics.css'

type Count = number | null
type Filter = [string, 'eq' | 'gte' | 'lt', string | number | boolean]
type Slice = { label: string; count: Count; color: string }
type Month = { label: string; hotel: Count; tickets: Count }
type RecentRoom = {
  id: string; room_number: string; name: string; price_per_night: number
  status: string; is_published: boolean
}
const palette = ['#ddb84b', '#71b9a0', '#da817d', '#88a5dd', '#b69ae5', '#d49461', '#9eacae']
const metrics = [
  { key: 'rooms', label: 'Hotel rooms', icon: BedDouble, table: 'rooms' },
  { key: 'customers', label: 'Customers', icon: Users, table: 'profiles', filter: ['role', 'eq', 'customer'] as Filter },
  { key: 'bookings', label: 'Hotel reservations', icon: CalendarDays, table: 'reservations' },
  { key: 'cinema', label: 'Cinema halls', icon: Film, table: 'halls', filter: ['kind', 'eq', 'cinema'] as Filter },
  { key: 'theatre', label: 'Theatre halls', icon: Theater, table: 'halls', filter: ['kind', 'eq', 'theatre'] as Filter },
  { key: 'tickets', label: 'Ticket reservations', icon: Ticket, table: 'ticket_reservations' }
]
const format = (n: Count | undefined) => n == null ? '—' : n.toLocaleString('en-EG')

function Donut({ title, subtitle, slices, loading }: {
  title: string; subtitle: string; slices: Slice[] | null; loading: boolean
}) {
  const [selected, setSelected] = useState<string | null>(null)
  const valid = slices !== null && slices.every(s => s.count !== null)
  const total = valid ? slices!.reduce((sum, s) => sum + (s.count ?? 0), 0) : 0
  const focus = slices?.find(s => s.label === selected)
  const circumference = 2 * Math.PI * 68
  let offset = 0
  return <section className="admin-panel analytics-chart">
    <h2>{title}</h2><p className="analytics-subtitle">{subtitle}</p>
    {loading ? <div className="analytics-empty">Loading chart…</div> : !valid ?
      <div className="analytics-empty">Chart data unavailable.</div> :
      <>
        <div className="analytics-ring-wrap">
          <svg viewBox="0 0 168 168" className="analytics-ring" role="img" aria-label={title + ': ' + slices!.map(s => s.label + ' ' + format(s.count)).join(', ')}>
            <circle cx="84" cy="84" r="68" fill="none" stroke="#382b2d" strokeWidth="18" />
            {total > 0 && slices!.map(s => {
              const length = (s.count ?? 0) / total * circumference
              const start = offset
              offset += length
              return length > 0 && <circle key={s.label} cx="84" cy="84" r="68" fill="none"
                stroke={s.color} strokeWidth="18" transform="rotate(-90 84 84)"
                strokeDasharray={length + ' ' + (circumference - length)}
                strokeDashoffset={-start}
                opacity={focus && focus.label !== s.label ? 0.25 : 1}>
                <title>{s.label}: {format(s.count)}</title>
              </circle>
            })}
          </svg>
          <div className="analytics-ring-center" aria-live="polite">
            <strong>{format(focus ? focus.count : total)}</strong>
            <span>{focus ? (total ? Math.round((focus.count ?? 0) / total * 100) + '%' : '0%') : 'Total'}</span>
          </div>
        </div>
        {total === 0 && <p className="analytics-empty-note">No records yet</p>}
        <div className="analytics-legend">
          {slices!.map(s => <button key={s.label} type="button" className="analytics-legend-item"
            aria-pressed={selected === s.label} onClick={() => setSelected(old => old === s.label ? null : s.label)}>
            <span className="analytics-dot" style={{ background: s.color }} />
            <span className="analytics-label">{s.label}</span>
            <strong>{format(s.count)}</strong>
          </button>)}
        </div>
      </>}
  </section>
}

function Trends({ months, loading }: { months: Month[]; loading: boolean }) {
  const available = months.length > 0 && months.every(m => m.hotel !== null && m.tickets !== null)
  const max = Math.max(1, ...months.flatMap(m => [m.hotel ?? 0, m.tickets ?? 0]))
  return <section className="admin-panel analytics-trends">
    <h2>Monthly reservation trends</h2>
    <p className="analytics-subtitle">Reservations created in the last six calendar months, including cancelled reservations.</p>
    <div className="analytics-key">
      <span><i className="analytics-dot" style={{ background: palette[0] }} /> Hotel</span>
      <span><i className="analytics-dot" style={{ background: palette[1] }} /> Cinema &amp; theatre tickets</span>
    </div>
    {loading ? <div className="analytics-empty">Loading trends…</div> : !available ?
      <div className="analytics-empty">Trend data unavailable.</div> :
      <div className="analytics-months">
        {months.map(m => <div className="analytics-month" key={m.label}>
          <div className="analytics-bars">
            {([['Hotel', m.hotel, palette[0]], ['Tickets', m.tickets, palette[1]]] as const).map(([kind, value, color]) =>
              <div className="analytics-bar" key={kind} title={kind + ': ' + format(value)}>
                <span>{format(value)}</span>
                <div className="analytics-bar-fill" style={{ background: color, height: Math.max(value ? 2 : 0, (value ?? 0) / max * 100) + '%' }} />
                <span className="analytics-sr-only">{m.label} {kind}: {format(value)}</span>
              </div>
            )}
          </div>
          <div className="analytics-month-label">{m.label}</div>
        </div>)}
      </div>}
    {available && months.every(m => m.hotel === 0 && m.tickets === 0) && !loading && <p className="analytics-empty-note">No reservations recorded in this period.</p>}
  </section>
}

export default function Dashboard() {
  const [values, setValues] = useState<Record<string, Count>>({})
  const [roomStatus, setRoomStatus] = useState<Slice[] | null>(null)
  const [roomTypes, setRoomTypes] = useState<Slice[] | null>(null)
  const [hotelStatus, setHotelStatus] = useState<Slice[] | null>(null)
  const [ticketStatus, setTicketStatus] = useState<Slice[] | null>(null)
  const [months, setMonths] = useState<Month[]>([])
  const [recent, setRecent] = useState<RecentRoom[] | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)
  const [updated, setUpdated] = useState<Date | null>(null)

  useEffect(() => {
    let active = true
    const issues: string[] = []
    const message = (err: unknown) => err && typeof err === 'object' && 'message' in err ? String(err.message) : 'Connection failed'
    async function count(table: string, filters: Filter[] = []): Promise<Count> {
      try {
        let query = supabase.from(table).select('*', { count: 'exact', head: true })
        for (const [field, op, value] of filters) {
          if (op === 'eq') query = query.eq(field, value)
          else if (op === 'gte') query = query.gte(field, value)
          else query = query.lt(field, value)
        }
        const result = await query
        if (result.error) throw result.error
        if (result.count === null) throw new Error('Count unavailable')
        return result.count
      } catch (err) {
        issues.push(table + ': ' + message(err))
        return null
      }
    }
    async function statusSlices(table: string, options: [string, string, string][]): Promise<Slice[]> {
      return Promise.all(options.map(async ([status, label, color]) => ({
        label, color, count: await count(table, [['status', 'eq', status]])
      })))
    }
    async function types(): Promise<Slice[] | null> {
      try {
        const items = await loadRoomTypes()
        return await Promise.all(items.map(async (type, i) => ({
          label: type.name, color: palette[i % palette.length], count: await count('rooms', [['room_type_id', 'eq', type.id]])
        })))
      } catch (err) { issues.push('room_types: ' + message(err)); return null }
    }
    async function trends(): Promise<Month[]> {
      const now = new Date()
      return Promise.all(Array.from({ length: 6 }, async (_, i) => {
        const start = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
        const end = new Date(now.getFullYear(), now.getMonth() - 4 + i, 1)
        const filters: Filter[] = [['created_at', 'gte', start.toISOString()], ['created_at', 'lt', end.toISOString()]]
        const [hotel, tickets] = await Promise.all([count('reservations', filters), count('ticket_reservations', filters)])
        return { label: start.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), hotel, tickets }
      }))
    }
    async function recentRooms(): Promise<RecentRoom[] | null> {
      try {
        const result = await supabase.from('rooms').select('id,room_number,name,price_per_night,status,is_published')
          .order('created_at', { ascending: false }).limit(5)
        if (result.error) throw result.error
        return (result.data ?? []) as RecentRoom[]
      } catch (err) { issues.push('Recent rooms: ' + message(err)); return null }
    }
    async function load() {
      const [metricResults, operational, typesResult, reservations, tickets, trend, latest] = await Promise.all([
        Promise.all(metrics.map(async m => [m.key, await count(m.table, m.filter ? [m.filter] : [])] as const)),
        Promise.all([
          count('rooms', [['status', 'eq', 'active'], ['is_published', 'eq', true]]),
          count('rooms', [['status', 'eq', 'active'], ['is_published', 'eq', false]]),
          count('rooms', [['status', 'eq', 'maintenance']])
        ]),
        types(),
        statusSlices('reservations', [
          ['pending', 'Pending', palette[0]], ['confirmed', 'Confirmed', palette[1]],
          ['checked_in', 'Checked in', palette[3]], ['checked_out', 'Checked out', palette[4]],
          ['cancelled', 'Cancelled', palette[2]], ['rejected', 'Rejected', palette[5]]
        ]),
        statusSlices('ticket_reservations', [['confirmed', 'Confirmed', palette[1]], ['cancelled', 'Cancelled', palette[2]]]),
        trends(), recentRooms()
      ])
      if (!active) return
      setValues(Object.fromEntries(metricResults))
      setRoomStatus([
        { label: 'Active / published', count: operational[0], color: palette[1] },
        { label: 'Active / hidden', count: operational[1], color: palette[0] },
        { label: 'Maintenance', count: operational[2], color: palette[2] }
      ])
      setRoomTypes(typesResult)
      setHotelStatus(reservations)
      setTicketStatus(tickets)
      setMonths(trend)
      setRecent(latest)
      setErrors([...new Set(issues)])
      setUpdated(new Date())
      setLoading(false)
    }
    void load()
    return () => { active = false }
  }, [refresh])

  return <div className="admin-content analytics-dashboard">
    <div className="admin-heading">
      <div>
        <p className="admin-kicker">ACT ONE ADMINISTRATION</p>
        <h1>Overview &amp; Analytics</h1>
        <p>Hotel, cinema and theatre performance at a glance.</p>
        {updated && <p className="analytics-updated">Last refreshed: {updated.toLocaleString('en-EG')}</p>}
      </div>
      <button className="admin-button admin-secondary" type="button" disabled={loading} onClick={() => {
        setLoading(true); setRefresh(value => value + 1)
      }}><RefreshCw size={17} /> {loading ? 'Loading…' : 'Refresh'}</button>
    </div>
    {errors.length > 0 && <div className="admin-error" role="alert">
      Some dashboard data could not be loaded.
      <ul>{errors.map(error => <li key={error}>{error}</li>)}</ul>
    </div>}
    <div className="admin-metrics">
      {metrics.map(metric => {
        const Icon = metric.icon
        return <article className="admin-metric" key={metric.key}>
          <Icon size={24} /><p>{metric.label}</p><strong>{loading ? '…' : format(values[metric.key])}</strong>
        </article>
      })}
    </div>
    <div className="analytics-grid">
      <Donut title="Room status" subtitle="Operational and publication status, not occupancy." slices={roomStatus} loading={loading} />
      <Donut title="Room types" subtitle="Distribution of registered hotel rooms." slices={roomTypes} loading={loading} />
      <Donut title="Hotel reservations" subtitle="All-time reservations by current status." slices={hotelStatus} loading={loading} />
      <Donut title="Ticket reservations" subtitle="Cinema and theatre combined, by current status." slices={ticketStatus} loading={loading} />
    </div>
    <Trends months={months} loading={loading} />
    <section className="admin-panel">
      <div className="admin-panel-title">
        <div><h2>Recently added rooms</h2><p>Up to five of your newest hotel rooms.</p></div>
        <Link to="/admin/rooms" className="admin-button"><Plus size={18} /> Manage rooms</Link>
      </div>
      {loading ? <p className="admin-small">Loading rooms…</p> : recent === null ?
        <p className="admin-small">Room data unavailable.</p> : !recent.length ?
        <p className="admin-small">No rooms in the database yet. Add your first room in Manage rooms.</p> :
        <div className="analytics-room-list">
          {recent.map(room => <article key={room.id} className="analytics-room">
            <div><strong>{room.name}</strong><span>Room {room.room_number}</span></div>
            <div><strong>{Number(room.price_per_night).toLocaleString('en-EG')} EGP</strong><span>Per night</span></div>
            <span className={'analytics-status ' + (room.status === 'active' && room.is_published ? 'analytics-status-green' : '')}>
              {room.status === 'maintenance' ? 'Maintenance' : room.is_published ? 'Published' : 'Hidden'}
            </span>
          </article>)}
        </div>}
    </section>
  </div>
}
