import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Search, Pencil, Trash2, X, ImagePlus, BedDouble } from 'lucide-react'
import {
  loadRooms, loadRoomTypes, saveRoom, deleteRoom,
  uploadRoomImage, removeRoomImage, validateRoomImages
} from '../../services/roomService'
import type { Room, RoomType, RoomInput, RoomImage } from '../../services/roomService'
import './admin.css'

function messageOf(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return 'An unexpected error occurred.'
}

interface FormFields {
  room_number: string
  name: string
  room_type_id: string
  description: string
  price_per_night: string
  max_guests: string
  floor: string
  amenities: string
  status: 'active' | 'maintenance'
  is_published: boolean
}

const emptyForm: FormFields = {
  room_number: '', name: '', room_type_id: '', description: '',
  price_per_night: '', max_guests: '1', floor: '', amenities: '',
  status: 'active', is_published: false
}

export default function ManageRooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [types, setTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormFields>(emptyForm)
  const [files, setFiles] = useState<File[]>([])

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const [roomData, typeData] = await Promise.all([loadRooms(), loadRoomTypes()])
        if (active) {
          setRooms(roomData)
          setTypes(typeData)
        }
      } catch (error) {
        if (active) setError(messageOf(error))
      } finally {
        if (active) setLoading(false)
      }
    }
    void init()
    return () => { active = false }
  }, [])

  async function reloadRooms() {
    setRooms(await loadRooms())
  }

  function field<K extends keyof FormFields>(key: K, value: FormFields[K]) {
    setForm(old => ({ ...old, [key]: value }))
  }

  function begin(room?: Room) {
    setError('')
    setNotice('')
    setFiles([])
    setEditingId(room?.id ?? null)
    setForm(room ? {
      room_number: room.room_number,
      name: room.name,
      room_type_id: String(room.room_type_id),
      description: room.description ?? '',
      price_per_night: String(room.price_per_night),
      max_guests: String(room.max_guests),
      floor: room.floor === null ? '' : String(room.floor),
      amenities: (room.amenities ?? []).join(', '),
      status: room.status,
      is_published: room.is_published
    } : { ...emptyForm, room_type_id: String(types[0]?.id ?? '') })
    setFormOpen(true)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function closeForm() {
    setFormOpen(false)
    setEditingId(null)
    setFiles([])
  }

  const editingRoom = rooms.find(room => room.id === editingId)
  const typeName = (id: number) => types.find(type => type.id === id)?.name ?? 'Unknown type'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    let roomId: string | undefined
    try {
      validateRoomImages(files)

      const price = Number(form.price_per_night)
      const guests = Number(form.max_guests)
      const floor = form.floor.trim() === '' ? null : Number(form.floor)
      const typeId = Number(form.room_type_id)

      if (!form.name.trim() || !form.room_number.trim()) throw new Error('Enter the room name and number.')
      if (!types.some(type => type.id === typeId)) throw new Error('Select a valid room type.')
      if (!form.price_per_night.trim() || !Number.isFinite(price) || price < 0 || price > 99999999.99) throw new Error('Enter a valid price.')
      if (!Number.isInteger(guests) || guests < 1 || guests > 100) throw new Error('Maximum guests must be between 1 and 100.')
      if (floor !== null && !Number.isInteger(floor)) throw new Error('Floor must be a whole number.')

      const payload: RoomInput = {
        room_number: form.room_number.trim(),
        name: form.name.trim(),
        room_type_id: typeId,
        description: form.description.trim() || null,
        price_per_night: price,
        max_guests: guests,
        floor,
        amenities: [...new Set(form.amenities.split(',').map(value => value.trim()).filter(Boolean))],
        status: form.status,
        is_published: form.is_published
      }

      roomId = await saveRoom(payload, editingId ?? undefined)
      setEditingId(roomId)
      let primary = !editingRoom?.room_images?.length
      const failed: File[] = []
      const failures: string[] = []
      for (const file of files) {
        try {
          await uploadRoomImage(roomId, file, primary)
          primary = false
        } catch (error) {
          failed.push(file)
          failures.push(file.name + ': ' + messageOf(error))
        }
      }
      setFiles(failed)
      await reloadRooms()
      if (failed.length) {
        setNotice('Room saved successfully.')
        setError('Some images could not be uploaded. You can choose or retry the remaining files. ' + failures.join(' • '))
      } else {
        setNotice(editingId ? 'Room updated successfully.' : 'Room added successfully.')
        closeForm()
      }
    } catch (error) {
      setError((roomId ? 'Room saved, but a later operation failed: ' : '') + messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  async function removeImage(room: Room, image: RoomImage) {
    if (!window.confirm('Remove this photograph from the room?')) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const warning = await removeRoomImage(room.id, image)
      setNotice(warning || 'Photograph removed.')
      await reloadRooms()
    } catch (error) {
      setError(messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  async function removeRoom(room: Room) {
    if (!window.confirm('Permanently delete room ' + room.room_number + ' — ' + room.name + '?')) return
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const warning = await deleteRoom(room)
      if (editingId === room.id) closeForm()
      setNotice(warning || 'Room deleted.')
      await reloadRooms()
    } catch (error) {
      setError(messageOf(error))
    } finally {
      setBusy(false)
    }
  }

  const visible = rooms.filter(room =>
    (!typeFilter || String(room.room_type_id) === typeFilter) &&
    (room.name + ' ' + room.room_number + ' ' + typeName(room.room_type_id))
      .toLowerCase().includes(search.toLowerCase().trim())
  )

  return (
    <div className="admin-content">
      <div className="admin-heading">
        <div>
          <h1>Hotel rooms</h1>
          <p>Add and manage individual accommodation units.</p>
        </div>
        <button type="button" className="admin-button" disabled={loading || busy || !types.length} onClick={() => begin()}>
          <Plus size={19} /> Add room
        </button>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {notice && <p className="admin-success" role="status">{notice}</p>}

      {formOpen && (
        <section className="admin-panel admin-room-form">
          <div className="admin-panel-title">
            <h2>{editingId ? 'Edit room' : 'Add new room'}</h2>
            <button type="button" className="admin-icon-button" aria-label="Close room form" disabled={busy} onClick={closeForm}><X size={20} /></button>
          </div>
          <form onSubmit={submit}>
            <div className="admin-form-grid">
              <label>Room name
                <input required maxLength={150} value={form.name} onChange={e => field('name', e.target.value)} placeholder="Omar Sharif Suite" disabled={busy} />
              </label>
              <label>Room number
                <input required maxLength={30} value={form.room_number} onChange={e => field('room_number', e.target.value)} placeholder="301" disabled={busy} />
              </label>
              <label>Room type
                <select required value={form.room_type_id} onChange={e => field('room_type_id', e.target.value)} disabled={busy}>
                  <option value="">Select room type</option>
                  {types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
              </label>
              <label>Price per night (EGP)
                <input type="number" min="0" max="99999999.99" step="0.01" required value={form.price_per_night} onChange={e => field('price_per_night', e.target.value)} disabled={busy} />
              </label>
              <label>Maximum guests
                <input type="number" min="1" max="100" step="1" required value={form.max_guests} onChange={e => field('max_guests', e.target.value)} disabled={busy} />
              </label>
              <label>Floor
                <input type="number" step="1" value={form.floor} onChange={e => field('floor', e.target.value)} disabled={busy} />
              </label>
              <label>Operational status
                <select value={form.status} onChange={e => field('status', e.target.value as FormFields['status'])} disabled={busy}>
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={form.is_published} onChange={e => field('is_published', e.target.checked)} disabled={busy} />
                Publish on the website
              </label>
              <label className="admin-form-wide">Description
                <textarea rows={4} value={form.description} onChange={e => field('description', e.target.value)} disabled={busy} />
              </label>
              <label className="admin-form-wide">Amenities (separated by commas)
                <input placeholder="Wi-Fi, Smart TV, Air conditioning" value={form.amenities} onChange={e => field('amenities', e.target.value)} disabled={busy} />
              </label>
            </div>

            <div className="admin-photos">
              <h3>Room photographs</h3>
              {editingRoom && editingRoom.room_images.length > 0 && (
                <div className="admin-photo-grid">
                  {editingRoom.room_images.map(image => (
                    <div className="admin-photo" key={image.id}>
                      <img src={image.image_url} alt={editingRoom.name + ' photograph'} loading="lazy" />
                      <button type="button" className="admin-button admin-danger" disabled={busy} onClick={() => removeImage(editingRoom, image)}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <label className="admin-upload">
                <ImagePlus size={25} />
                <strong>Add photographs</strong>
                <span>JPG, PNG or WebP. Maximum 5 MB per file.</span>
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
                  onChange={e => {
                    setFiles(Array.from(e.target.files ?? []))
                  }} />
              </label>
              {files.length > 0 && <p className="admin-small">{files.length} file(s) selected: {files.map(file => file.name).join(', ')}</p>}
            </div>

            <div className="admin-form-actions">
              <button type="button" className="admin-button admin-secondary" disabled={busy} onClick={closeForm}>Cancel</button>
              <button type="submit" className="admin-button" disabled={busy}>{busy ? 'Saving…' : 'Save room'}</button>
            </div>
          </form>
        </section>
      )}

      <div className="admin-room-tools">
        <label className="admin-search">
          <Search size={18} />
          <input aria-label="Search rooms" placeholder="Search by room name or number" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <select aria-label="Filter by room type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All room types</option>
          {types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
        </select>
      </div>
      {loading ? <p role="status">Loading rooms…</p> : (
        <>
          <p className="admin-small">{visible.length} of {rooms.length} rooms</p>
          {!visible.length && <div className="admin-empty">
            <BedDouble size={35} />
            <h2>{rooms.length ? 'No matching rooms' : 'No rooms yet'}</h2>
            <p>{rooms.length ? 'Try changing your search or filter.' : 'Add your first hotel room using the button above.'}</p>
            {!types.length && <p>No room types found. Check your Supabase room_types table.</p>}
          </div>}
          <div className="admin-room-grid">
            {visible.map(room => {
              const photo = room.room_images?.find(img => img.is_primary) ?? room.room_images?.[0]
              return <article className="admin-room-card" key={room.id}>
                {photo ? <img className="admin-room-cover" src={photo.image_url} alt={room.name + ' room'} loading="lazy" />
                  : <div className="admin-room-placeholder"><BedDouble size={34} /><span>No photograph</span></div>}
                <div className="admin-room-body">
                  <div className="admin-room-labels">
                    <span className="admin-status">{typeName(room.room_type_id)}</span>
                    <span className={'admin-status ' + (room.status === 'maintenance' ? 'admin-status-warning' : 'admin-status-green')}>{room.status === 'active' ? 'Active' : 'Maintenance'}</span>
                    <span className="admin-status">{room.is_published ? 'Published' : 'Hidden'}</span>
                  </div>
                  <p className="admin-number">Room {room.room_number}</p>
                  <h2>{room.name}</h2>
                  <p className="admin-price">{Number(room.price_per_night).toLocaleString('en-EG')} EGP <small>/ night</small></p>
                  <p className="admin-small">{room.max_guests} guest(s){room.floor === null ? '' : ' · Floor ' + room.floor}</p>
                  <div className="admin-room-actions">
                    <button type="button" className="admin-button admin-secondary" disabled={busy} onClick={() => begin(room)}><Pencil size={16} /> Edit</button>
                    <button type="button" className="admin-button admin-danger" disabled={busy} onClick={() => removeRoom(room)}><Trash2 size={16} /> Delete</button>
                  </div>
                </div>
              </article>
            })}
          </div>
        </>
      )}
    </div>
  )
}
