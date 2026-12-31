import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Film, Theater, Plus, RefreshCw, Search, Pencil, X } from 'lucide-react'
import { hallSeatCount, loadHalls, rowLabel, saveHall } from '../../services/hallService'
import type { Hall, HallKind } from '../../services/hallService'
import { bookingError } from '../../services/reservationService'
import './admin.css'
import './halls-admin.css'

interface FormState {
  id: string | null
  name: string
  kind: HallKind
  rows: string
  columns: string
  active: boolean
}
const blank = (): FormState => ({ id: null, name: '', kind: 'cinema', rows: '6', columns: '8', active: true })
// PostgreSQL INTEGER is the underlying storage type; no project-specific size cap.
const validDimension = (value: string) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 2147483647
const seatCapacity = (rows: number, columns: number) => BigInt(rows) * BigInt(columns)
const rowPageSize = 12
const columnPageSize = 16
const asLabel = (kind: HallKind) => kind === 'cinema' ? 'Cinema' : 'Theatre'

function SeatPreview({ rows, columns, kind }: { rows: number; columns: number; kind: HallKind }) {
  const [rowPage, setRowPage] = useState(0)
  const [colPage, setColPage] = useState(0)
  const maxRowPage = Math.ceil(rows / rowPageSize) - 1
  const maxColPage = Math.ceil(columns / columnPageSize) - 1
  const currentRowPage = Math.min(rowPage, maxRowPage)
  const currentColPage = Math.min(colPage, maxColPage)
  const rowStart = currentRowPage * rowPageSize
  const colStart = currentColPage * columnPageSize
  const shownRows = Math.min(rowPageSize, rows - rowStart)
  const shownCols = Math.min(columnPageSize, columns - colStart)
  return <section className="hall-preview">
    <div className="hall-preview-heading">
      <h3>Seat layout preview</h3>
      <strong>{seatCapacity(rows, columns).toLocaleString()} seats</strong>
    </div>
    <p className="admin-small">Showing rows {rowLabel(rowStart + 1)}–{rowLabel(rowStart + shownRows)}, columns {colStart + 1}–{colStart + shownCols}. Scroll horizontally if needed.</p>
    {(maxRowPage > 0 || maxColPage > 0) && <div className="hall-preview-nav">
      {maxRowPage > 0 && <div>
        <button type="button" className="admin-button admin-secondary" disabled={currentRowPage === 0} onClick={() => setRowPage(currentRowPage - 1)}>Previous rows</button>
        <button type="button" className="admin-button admin-secondary" disabled={currentRowPage === maxRowPage} onClick={() => setRowPage(currentRowPage + 1)}>Next rows</button>
      </div>}
      {maxColPage > 0 && <div>
        <button type="button" className="admin-button admin-secondary" disabled={currentColPage === 0} onClick={() => setColPage(currentColPage - 1)}>Previous columns</button>
        <button type="button" className="admin-button admin-secondary" disabled={currentColPage === maxColPage} onClick={() => setColPage(currentColPage + 1)}>Next columns</button>
      </div>}
    </div>}
    <div className="hall-preview-scroll" tabIndex={0} role="region"
      aria-label={asLabel(kind) + ' layout with ' + rows + ' rows and ' + columns + ' seats per row'}>
      <div className="hall-preview-inner">
        <div className="hall-screen">{kind === 'cinema' ? 'SCREEN' : 'STAGE'}</div>
        <div className="hall-seat-map" aria-hidden="true">
          {Array.from({ length: shownRows }, (_, row) => <div className="hall-seat-row" key={rowStart + row}>
            <span className="hall-row-label">{rowLabel(rowStart + row + 1)}</span>
            {Array.from({ length: shownCols }, (_, col) => <span className="hall-seat" key={colStart + col} title={rowLabel(rowStart + row + 1) + (colStart + col + 1)}>{colStart + col + 1}</span>)}
          </div>)}
        </div>
      </div>
    </div>
    <p className="admin-small">Preview pages do not limit the actual hall dimensions. Rows use letter labels.</p>
  </section>
}

export default function ManageHalls() {
  const [halls, setHalls] = useState<Hall[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const [form, setForm] = useState<FormState | null>(null)
  const formRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let active = true
    async function run() {
      try {
        const data = await loadHalls()
        if (active) setHalls(data)
      } catch (err) {
        if (active) setError(bookingError(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    void run()
    return () => { active = false }
  }, [refresh])

  const open = form !== null
  useEffect(() => {
    if (open) formRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }, [open])

  function reload() {
    setLoading(true)
    setError('')
    setRefresh(old => old + 1)
  }

  function start(hall?: Hall) {
    setNotice('')
    setError('')
    setForm(hall ? {
      id: hall.id, name: hall.name, kind: hall.kind,
      rows: String(hall.row_count), columns: String(hall.seats_per_row), active: hall.is_active
    } : blank())
  }

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm(old => old ? { ...old, [field]: value } : null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form || busy) return
    setNotice('')
    setError('')
    if (!form.name.trim() || !validDimension(form.rows) || !validDimension(form.columns)) {
      setError('Enter a hall name and positive whole-number dimensions within the database integer range.')
      return
    }
    const expected = seatCapacity(Number(form.rows), Number(form.columns))
    const existing = halls.find(hall => hall.id === form.id)
    const changed = !existing || existing.row_count !== Number(form.rows) || existing.seats_per_row !== Number(form.columns)
    if (changed && expected > BigInt(2500) &&
        !window.confirm('This layout contains ' + expected.toLocaleString() + ' seats. Large halls may exceed available database storage or request time limits. Continue?')) return
    setBusy(true)
    try {
      const id = await saveHall({
        id: form.id, name: form.name, kind: form.kind,
        rows: Number(form.rows), columns: Number(form.columns), active: form.active
      })
      let message = 'Hall saved successfully. Layout capacity: ' + expected.toLocaleString() + ' seats.'
      try {
        const count = await hallSeatCount(id)
        if (count !== null && BigInt(count) === expected) message = 'Hall saved. Verified ' + count.toLocaleString() + ' generated seats.'
        else if (count !== null) message += ' Database seat count: ' + count.toLocaleString() + '. Please review the layout.'
      } catch {
        message += ' Seat count could not be independently verified.'
      }
      setForm(null)
      setNotice(message)
      reload()
    } catch (err) {
      setError(bookingError(err))
    } finally {
      setBusy(false)
    }
  }

  const visible = halls.filter(hall =>
    (!filter || hall.kind === filter) &&
    (hall.name + ' ' + asLabel(hall.kind)).toLowerCase().includes(search.trim().toLowerCase()))
  const total = (kind: HallKind) => halls.filter(hall => hall.kind === kind).length
  const capacity = halls.reduce((sum, hall) => sum + seatCapacity(hall.row_count, hall.seats_per_row), BigInt(0))

  return <div className="admin-content hall-admin">
    <div className="admin-heading">
      <div><p className="admin-kicker">ENTERTAINMENT OPERATIONS</p>
        <h1>Cinema &amp; theatre halls</h1>
        <p>Create and configure venues and their seating layouts.</p>
      </div>
      <div className="hall-heading-actions">
        <button type="button" className="admin-button admin-secondary" disabled={busy || loading}
          onClick={() => { setNotice(''); reload() }}><RefreshCw size={17} /> Refresh</button>
        <button type="button" className="admin-button" disabled={busy || open} onClick={() => start()}>
          <Plus size={17} /> Add hall
        </button>
      </div>
    </div>
    {notice && <p className="admin-success" role="status">{notice}</p>}
    {!open && error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-metrics">
      <article className="admin-metric"><Film size={24} /><p>Cinema halls</p><strong>{loading ? '…' : error && !halls.length ? '—' : total('cinema')}</strong></article>
      <article className="admin-metric"><Theater size={24} /><p>Theatre halls</p><strong>{loading ? '…' : error && !halls.length ? '—' : total('theatre')}</strong></article>
      <article className="admin-metric"><p>Configured seat capacity</p><strong>{loading ? '…' : error && !halls.length ? '—' : capacity.toLocaleString()}</strong></article>
    </div>

    {form && <section ref={formRef} className="admin-panel hall-form">
      <div className="admin-panel-title"><div><h2>{form.id ? 'Edit hall' : 'Create hall'}</h2>
        <p>Seats are generated automatically when the hall is saved.</p></div>
        <button type="button" className="admin-icon-button" aria-label="Close hall form" disabled={busy} onClick={() => { setForm(null); setError('') }}><X size={19} /></button>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="hall-fieldset">
          <div className="admin-form-grid">
            <label>Hall name
              <input required maxLength={120} placeholder="Cinema Hall 1" value={form.name} onChange={e => update('name', e.target.value)} />
            </label>
            <label>Venue type
              <select value={form.kind} onChange={e => update('kind', e.target.value as HallKind)}>
                <option value="cinema">Cinema</option><option value="theatre">Theatre</option>
              </select>
            </label>
            <label>Number of rows
              <input required type="number" min="1" step="1" value={form.rows} onChange={e => update('rows', e.target.value)} />
            </label>
            <label>Seats per row (columns)
              <input required type="number" min="1" step="1" value={form.columns} onChange={e => update('columns', e.target.value)} />
            </label>
            <label className="admin-checkbox admin-form-wide">
              <input type="checkbox" checked={form.active} onChange={e => update('active', e.target.checked)} /> Active and available for scheduling
            </label>
          </div>
          {form.id && <p className="admin-small">Hall dimensions and type cannot be changed after showtimes have been created. You can still change the name or deactivate it.</p>}
          {validDimension(form.rows) && validDimension(form.columns) ?
            <SeatPreview key={form.rows + ":" + form.columns} rows={Number(form.rows)} columns={Number(form.columns)} kind={form.kind} /> :
            <p className="admin-small">Enter positive whole-number dimensions to preview seats.</p>}
          <div className="admin-form-actions">
            <button type="button" className="admin-button admin-secondary" onClick={() => { setForm(null); setError('') }}>Cancel</button>
            <button type="submit" className="admin-button" disabled={busy}>{busy ? 'Saving hall…' : 'Save hall'}</button>
          </div>
        </fieldset>
      </form>
    </section>}

    <section className="admin-panel">
      <div className="admin-panel-title"><div><h2>Configured halls</h2><p>Manage cinema and theatre venues.</p></div></div>
      <div className="admin-room-tools">
        <label className="admin-search"><Search size={18} /><input aria-label="Search halls" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search halls" /></label>
        <select aria-label="Filter by hall type" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All types</option><option value="cinema">Cinema</option><option value="theatre">Theatre</option>
        </select>
      </div>
      {loading ? <p className="admin-small" role="status">Loading halls…</p> : visible.length === 0 ?
        <div className="admin-empty"><Film size={32} /><h2>{halls.length ? 'No matching halls' : 'No halls found'}</h2><p>{error ? 'Refresh to try again.' : halls.length ? 'Try changing the filters.' : 'Create a cinema or theatre hall to get started.'}</p></div> :
        <div className="hall-list">
          {visible.map(hall => {
            const Icon = hall.kind === 'cinema' ? Film : Theater
            return <article className="admin-room-card hall-card" key={hall.id}>
              <div className="hall-card-top"><Icon size={24} /><span className={'admin-status ' + (hall.is_active ? 'admin-status-green' : 'admin-status-warning')}>{hall.is_active ? 'Active' : 'Inactive'}</span></div>
              <p className="hall-kind">{asLabel(hall.kind)}</p><h3>{hall.name}</h3>
              <dl><div><dt>Rows</dt><dd>{hall.row_count}</dd></div><div><dt>Columns</dt><dd>{hall.seats_per_row}</dd></div><div><dt>Capacity</dt><dd>{seatCapacity(hall.row_count, hall.seats_per_row).toLocaleString()}</dd></div></dl>
              <button type="button" className="admin-button admin-secondary" disabled={busy || open} onClick={() => start(hall)}><Pencil size={16} /> Edit layout &amp; details</button>
            </article>
          })}
        </div>}
    </section>
  </div>
}
