import { useEffect, useState } from 'react'
import { BedDouble, Users, Search } from 'lucide-react'
import { loadRooms, loadRoomTypes } from '../../services/roomService'
import type { Room, RoomType } from '../../services/roomService'
import BookingForm from '../../components/booking/BookingForm'
import './rooms.css'
import '../../components/booking/booking.css'

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [types, setTypes] = useState<RoomType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [roomData, typeData] = await Promise.all([loadRooms(true), loadRoomTypes()])
        if (!active) return
        setRooms(roomData)
        setTypes(typeData)
      } catch {
        if (active) setError('Unable to load accommodation. Please refresh and try again.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  const typeName = (id: number) => types.find(type => type.id === id)?.name ?? 'Room'
  const visible = rooms.filter(room =>
    (!typeFilter || String(room.room_type_id) === typeFilter) &&
    (room.name + ' ' + room.room_number + ' ' + typeName(room.room_type_id))
      .toLowerCase().includes(search.trim().toLowerCase())
  )

  return (
    <section className="stay-page">
      <header className="stay-heading">
        <p>ACCOMMODATION</p>
        <h1>Find Your Perfect Stay</h1>
        <span>Discover the rooms and suites at ACT ONE.</span>
      </header>

      <div className="stay-filters">
        <label>
          <Search size={19} />
          <input aria-label="Search accommodation" placeholder="Search rooms" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
        <select aria-label="Room type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All room types</option>
          {types.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
        </select>
      </div>
      {loading && <p className="stay-feedback" role="status">Loading rooms…</p>}
      {error && <p className="stay-feedback" role="alert">{error}</p>}
      {!loading && !error && visible.length === 0 && <div className="stay-feedback">
        <BedDouble size={36} />
        <h2>{rooms.length ? 'No matching rooms' : 'Accommodation coming soon'}</h2>
        <p>{rooms.length ? 'Try a different search or room type.' : 'Check back as new rooms are added.'}</p>
      </div>}
      <div className="stay-grid">
        {visible.map(room => {
          const images = [...room.room_images].sort((a,b) => Number(Boolean(b.is_primary)) - Number(Boolean(a.is_primary)))
          return (
            <article className="stay-card" key={room.id}>
              {images[0] ? <img className="stay-cover" src={images[0].image_url} alt={room.name} loading="lazy" />
                : <div className="stay-placeholder"><BedDouble size={36} /></div>}
              <div className="stay-body">
                <p className="stay-type">{typeName(room.room_type_id)} · Room {room.room_number}</p>
                <h2>{room.name}</h2>
                <p className="stay-description">{room.description || 'Experience the comfort and elegance of ACT ONE.'}</p>
                <p className="stay-guests"><Users size={16} /> Up to {room.max_guests} guest(s)</p>
                {room.amenities && room.amenities.length > 0 && <ul className="stay-amenities">
                  {room.amenities.map(amenity => <li key={amenity}>{amenity}</li>)}
                </ul>}
                <p className="stay-price">{Number(room.price_per_night).toLocaleString('en-EG')} EGP <span>/ night</span></p>
                <button type="button" className="booking-button booking-room-toggle"
                  aria-expanded={selectedRoom === room.id}
                  onClick={() => setSelectedRoom(old => old === room.id ? null : room.id)}>
                  {selectedRoom === room.id ? 'Close reservation' : 'Reserve this room'}
                </button>
                {selectedRoom === room.id && <BookingForm key={room.id} room={room} />}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
