import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Armchair, RefreshCw, Check, MousePointer2 } from 'lucide-react'
import { loadHalls, rowLabel } from '../../services/hallService'
import type { Hall } from '../../services/hallService'
import { bookingError } from '../../services/reservationService'
import { configureSeats, loadConfigSeats } from '../../services/adminSeatService'
import type { ConfigSeat, SeatRange, SeatType } from '../../services/adminSeatService'
import './admin.css'
import './seats-admin.css'

const rowPageSize = 12
const colPageSize = 16
const seatLabel = (seat:ConfigSeat) => rowLabel(seat.row_number) + seat.seat_number
type RangeForm = { rowFrom:string; rowTo:string; columnFrom:string; columnTo:string }
const initialRange = (hall:Hall):RangeForm => ({rowFrom:'1',rowTo:'1',columnFrom:'1',columnTo:String(hall.seats_per_row)})

function HallSeats({hall}:{hall:Hall}){
  const [rowPage,setRowPage]=useState(0)
  const [colPage,setColPage]=useState(0)
  const [rows,setRows]=useState<ConfigSeat[]>([])
  const [selected,setSelected]=useState<ConfigSeat[]>([])
  const [mode,setMode]=useState<'individual'|'range'>('individual')
  const [range,setRange]=useState<RangeForm>(()=>initialRange(hall))
  const [seatType,setSeatType]=useState<''|SeatType>('')
  const [enabled,setEnabled]=useState<''|'yes'|'no'>('')
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [refresh,setRefresh]=useState(0)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [mapError,setMapError]=useState('')
  const rowFrom=rowPage*rowPageSize+1
  const columnFrom=colPage*colPageSize+1
  const rowTo=Math.min(hall.row_count,rowFrom+rowPageSize-1)
  const columnTo=Math.min(hall.seats_per_row,columnFrom+colPageSize-1)
  const validRange = (r:SeatRange) => Object.values(r).every(v=>Number.isInteger(v)&&v>0)
    &&r.rowFrom<=r.rowTo&&r.columnFrom<=r.columnTo&&r.rowTo<=hall.row_count&&r.columnTo<=hall.seats_per_row
  const numericRange:SeatRange={rowFrom:Number(range.rowFrom),rowTo:Number(range.rowTo),columnFrom:Number(range.columnFrom),columnTo:Number(range.columnTo)}
  const rangeCount=validRange(numericRange)?BigInt(numericRange.rowTo-numericRange.rowFrom+1)*BigInt(numericRange.columnTo-numericRange.columnFrom+1):BigInt(0)
  const selectedIds=new Set(selected.map(s=>s.id))
  const seatGrid=new Map(rows.map(s=>[s.row_number+':'+s.seat_number,s]))

  useEffect(()=>{
    let active=true
    async function load(){
      try {
        const data=await loadConfigSeats(hall.id,{rowFrom,rowTo,columnFrom,columnTo})
        if(active){
          setRows(data)
          const byId=new Map(data.map(s=>[s.id,s]))
          setSelected(old=>old.flatMap(s=>{
            const current=byId.get(s.id)
            if(current)return [current]
            const onPage=s.row_number>=rowFrom&&s.row_number<=rowTo&&s.seat_number>=columnFrom&&s.seat_number<=columnTo
            return onPage?[]:[s]
          }))
        }
      } catch(err){if(active){setRows([]);setMapError(bookingError(err))}}
      finally{if(active)setLoading(false)}
    }
    void load();return()=>{active=false}
  },[hall.id,rowFrom,rowTo,columnFrom,columnTo,refresh])

  function reload(){setLoading(true);setMapError('');setRefresh(v=>v+1)}
  function page(axis:'row'|'col',next:number){setLoading(true);setMapError('');if(axis==='row')setRowPage(next);else setColPage(next)}
  function toggle(group:ConfigSeat[]){
    if(!group.length||busy||loading||mode!=='individual')return
    setError('');setNotice('')
    setSelected(old=>{
      const ids=new Set(old.map(s=>s.id))
      const all=group.every(s=>ids.has(s.id))
      if(all){const remove=new Set(group.map(s=>s.id));return old.filter(s=>!remove.has(s.id))}
      return [...old,...group.filter(s=>!ids.has(s.id))]
    })
  }
  function setRangeField(key:keyof RangeForm,value:string){setRange(old=>({...old,[key]:value}));setError('');setNotice('')}
  function preset(type:'all'|'page'|'row'|'column'){
    const next:RangeForm=type==='all'?{rowFrom:'1',rowTo:String(hall.row_count),columnFrom:'1',columnTo:String(hall.seats_per_row)}:
      type==='page'?{rowFrom:String(rowFrom),rowTo:String(rowTo),columnFrom:String(columnFrom),columnTo:String(columnTo)}:
      type==='row'?{rowFrom:String(rowFrom),rowTo:String(rowFrom),columnFrom:'1',columnTo:String(hall.seats_per_row)}:
      {rowFrom:'1',rowTo:String(hall.row_count),columnFrom:String(columnFrom),columnTo:String(columnFrom)}
    setRange(next);setError('');setNotice('')
  }
  async function apply(){
    if(busy||loading||mapError||(!seatType&&!enabled))return
    const ids=mode==='individual'?selected.map(s=>s.id):null
    const chosenRange=mode==='range'?numericRange:null
    if((ids&&!ids.length)||(chosenRange&&!validRange(chosenRange))){setError('Select seats or enter a valid seating range.');return}
    const selection=ids?ids.length.toLocaleString():rangeCount.toLocaleString()
    const changeText=[seatType?'Set type to '+seatType:'',enabled?'Set availability to '+(enabled==='yes'?'enabled':'disabled'):''].filter(Boolean).join('; ')
    if(!window.confirm('Apply to '+selection+' seats in '+hall.name+'? '+changeText+'.'))return
    setBusy(true);setError('');setNotice('')
    try{
      const count=await configureSeats(hall.id,ids,chosenRange,seatType||null,enabled===''?null:enabled==='yes')
      setNotice(count+' seat(s) updated successfully.')
      setSelected([]);setSeatType('');setEnabled('');reload()
    }catch(err){setError(bookingError(err)+' Refresh before retrying if the connection was interrupted.')}
    finally{setBusy(false)}
  }
  return <>
    <section className="admin-panel sc-panel">
      <div className="admin-panel-title"><div><h2>{hall.name}</h2><p>{hall.kind==='cinema'?'Cinema':'Theatre'} · {hall.row_count.toLocaleString()} rows × {hall.seats_per_row.toLocaleString()} columns · {hall.is_active?'Active':'Inactive'}</p></div>
      <button type="button" className="admin-button admin-secondary" disabled={loading||busy} onClick={()=>{setNotice('');setError('');reload()}}><RefreshCw size={16}/> Refresh seats</button></div>
      {notice&&<p className="admin-success" role="status">{notice}</p>}
      {error&&<p className="admin-error" role="alert">{error}</p>}
      {mapError&&<p className="admin-error" role="alert">{mapError}</p>}
      <div className="sc-tabs">
        <button type="button" aria-pressed={mode==='individual'} disabled={busy} onClick={()=>setMode('individual')}><MousePointer2 size={17}/> Select seats</button>
        <button type="button" aria-pressed={mode==='range'} disabled={busy} onClick={()=>setMode('range')}>Bulk range</button>
      </div>
      <div className="sc-legend">{[['standard','Standard'],['vip','VIP'],['disabled','Disabled'],['selected','Selected']].map(([state,label])=><span key={state}><i className={'sc-dot sc-'+state}/>{label}</span>)}</div>
      <p className="admin-small">Rows {rowLabel(rowFrom)}–{rowLabel(rowTo)} · columns {columnFrom}–{columnTo}. Select seats or click a row or column label to select all visible seats in it.</p>
      <div className="sc-page-nav">
        {hall.row_count>rowPageSize&&<div><button type="button" className="admin-button admin-secondary" disabled={loading||busy||rowPage===0} onClick={()=>page('row',rowPage-1)}>Previous rows</button><button type="button" className="admin-button admin-secondary" disabled={loading||busy||rowTo>=hall.row_count} onClick={()=>page('row',rowPage+1)}>Next rows</button></div>}
        {hall.seats_per_row>colPageSize&&<div><button type="button" className="admin-button admin-secondary" disabled={loading||busy||colPage===0} onClick={()=>page('col',colPage-1)}>Previous columns</button><button type="button" className="admin-button admin-secondary" disabled={loading||busy||columnTo>=hall.seats_per_row} onClick={()=>page('col',colPage+1)}>Next columns</button></div>}
      </div>
      {loading?<p className="admin-small" role="status">Loading seat layout…</p>:!mapError&&<div className="sc-scroll" tabIndex={0} role="region" aria-label="Hall seating configuration map">
        <div className="sc-inner"><div className="sc-screen">{hall.kind==='cinema'?'SCREEN':'STAGE'}</div>
          <div className="sc-grid">
            <div className="sc-row"><span className="sc-row-label"/>
              {Array.from({length:columnTo-columnFrom+1},(_,ci)=><button className="sc-column-label" key={ci} disabled={busy||mode!=='individual'} type="button" aria-label={'Select visible column '+(columnFrom+ci)} onClick={()=>toggle(rows.filter(s=>s.seat_number===columnFrom+ci))}>{columnFrom+ci}</button>)}
            </div>
            {Array.from({length:rowTo-rowFrom+1},(_,ri)=><div className="sc-row" key={ri}>
              <button type="button" className="sc-row-label" disabled={busy||mode!=='individual'} aria-label={'Select visible row '+rowLabel(rowFrom+ri)} onClick={()=>toggle(rows.filter(s=>s.row_number===rowFrom+ri))}>{rowLabel(rowFrom+ri)}</button>
              {Array.from({length:columnTo-columnFrom+1},(_,ci)=>{
                const seat=seatGrid.get((rowFrom+ri)+':'+(columnFrom+ci))
                if(!seat)return <span className="sc-seat sc-missing" key={ci} aria-hidden="true">—</span>
                const marked=selectedIds.has(seat.id)
                const status=!seat.is_enabled?'disabled':seat.seat_type
                return <button key={seat.id} type="button" className={'sc-seat sc-'+status+(marked?' sc-selected':'')} aria-pressed={marked}
                  aria-label={seatLabel(seat)+', '+status+(marked?', selected':'')} title={seatLabel(seat)+' · '+status}
                  disabled={busy||mode!=='individual'} onClick={()=>toggle([seat])}>
                  {marked?<Check size={16}/>:<Armchair size={16}/>}<span>{seat.seat_number}</span></button>
              })}
            </div>)}
          </div>
        </div>
      </div>}
      <p className="admin-small">The map is divided into pages for responsiveness. These pages do not limit the size of the hall.</p>

      {mode==='individual'?
        <div className="sc-selection"><div><strong>{selected.length.toLocaleString()} selected seats</strong>
          {selected.length>0&&<p className="admin-small">{selected.slice(0,30).map(seatLabel).join(', ')}{selected.length>30?' and '+(selected.length-30)+' more':''}</p>}</div>
          <div><button type="button" className="admin-button admin-secondary" disabled={busy||loading||!!mapError||!rows.length} onClick={()=>toggle(rows)}>Toggle visible seats</button>
          <button type="button" className="admin-button admin-secondary" disabled={busy||!selected.length} onClick={()=>setSelected([])}>Clear selection</button></div></div>:
        <div className="sc-range"><h3>Bulk selection</h3><p className="admin-small">Use row and column numbers to select an entire row, column, rectangle or hall.</p>
          <div className="sc-presets">{(['row','column','page','all'] as const).map((type,i)=><button key={type} type="button" className="admin-button admin-secondary" disabled={busy} onClick={()=>preset(type)}>{['Current first row','Current first column','Visible page','Entire hall'][i]}</button>)}</div>
          <div className="admin-form-grid">
            <label>From row<input type="number" min="1" max={hall.row_count} value={range.rowFrom} disabled={busy} onChange={e=>setRangeField('rowFrom',e.target.value)}/></label>
            <label>To row<input type="number" min="1" max={hall.row_count} value={range.rowTo} disabled={busy} onChange={e=>setRangeField('rowTo',e.target.value)}/></label>
            <label>From column<input type="number" min="1" max={hall.seats_per_row} value={range.columnFrom} disabled={busy} onChange={e=>setRangeField('columnFrom',e.target.value)}/></label>
            <label>To column<input type="number" min="1" max={hall.seats_per_row} value={range.columnTo} disabled={busy} onChange={e=>setRangeField('columnTo',e.target.value)}/></label>
          </div>
          <p className="admin-small">{validRange(numericRange)?rangeCount.toLocaleString()+' seating positions selected.':'Enter a valid range within this hall.'}</p>
        </div>}
      <div className="sc-apply">
        <h3>Apply settings</h3><div className="admin-form-grid">
          <label>Seat type<select disabled={busy} value={seatType} onChange={e=>setSeatType(e.target.value as ''|SeatType)}><option value="">Keep existing type</option><option value="standard">Standard</option><option value="vip">VIP</option></select></label>
          <label>Seat availability<select disabled={busy} value={enabled} onChange={e=>setEnabled(e.target.value as ''|'yes'|'no')}><option value="">Keep existing availability</option><option value="yes">Enable seats</option><option value="no">Disable seats</option></select></label>
        </div>
        <p className="admin-small">The database prevents changing seats with active reservations. VIP seats automatically use the VIP ticket price.</p>
        <button type="button" className="admin-button" disabled={busy||loading||!!mapError||(!seatType&&!enabled)||(mode==='individual'?!selected.length:!validRange(numericRange))} onClick={()=>void apply()}>{busy?'Applying…':'Apply changes'}</button>
      </div>
    </section>
  </>
}

export default function ManageSeats(){
  const [halls,setHalls]=useState<Hall[]>([])
  const [hallId,setHallId]=useState('')
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [refresh,setRefresh]=useState(0)
  useEffect(()=>{
    let active=true
    async function load(){
      try{const result=await loadHalls();if(active){setHalls(result);setHallId(old=>result.some(h=>h.id===old)?old:result[0]?.id??'')}}
      catch(err){if(active)setError(bookingError(err))}
      finally{if(active)setLoading(false)}
    }
    void load();return()=>{active=false}
  },[refresh])
  const hall=halls.find(h=>h.id===hallId)
  return <div className="admin-content seat-configuration">
    <div className="admin-heading"><div><p className="admin-kicker">ENTERTAINMENT OPERATIONS</p><h1>Seat configuration</h1><p>Customize cinema and theatre seating by category and availability.</p></div></div>
    <section className="admin-panel"><div className="admin-panel-title"><div><h2>Select hall</h2><p>Choose a cinema or theatre.</p></div><button type="button" className="admin-button admin-secondary" disabled={loading} onClick={()=>{setLoading(true);setError('');setRefresh(v=>v+1)}}><RefreshCw size={17}/> Refresh halls</button></div>
      {loading?<p className="admin-small">Loading halls…</p>:error?<p className="admin-error" role="alert">{error}</p>:!halls.length?<p className="admin-small">No halls configured. <Link className="sc-link" to="/admin/halls">Create a hall first</Link>.</p>:
      <select aria-label="Choose hall" value={hallId} onChange={e=>setHallId(e.target.value)}>{halls.map(h=><option key={h.id} value={h.id}>{h.name} ({h.kind}){h.is_active?'':' — Inactive'}</option>)}</select>}
    </section>
    {!loading&&hall&&!error&&<HallSeats key={hall.id+':'+hall.row_count+':'+hall.seats_per_row} hall={hall}/>}
  </div>
}
