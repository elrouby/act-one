import { supabase } from '../lib/supabase'
import { loadHalls } from './hallService'
import type { Hall, HallKind } from './hallService'
import { loadShows, loadShowtimes } from './showService'
import type { Show, Showtime } from './showService'

export interface PublicShowtime {
  time: Showtime
  show: Show
  hall: Hall
}
export interface Seat {
  seat_id: string
  row_number: number
  seat_number: number
  seat_type: 'standard' | 'vip'
  is_enabled: boolean
  is_occupied: boolean
  unit_price: number
}
export interface TicketReceipt {
  reservation_id: string
  seat_count: number
  total_price: number
  status: 'confirmed'
}
type Relation<T> = T | T[] | null
type TicketShowtime = { starts_at: string; ends_at: string; shows: Relation<{ title: string; kind: HallKind }>; halls: Relation<{ name: string }> }
type ReservedSeat = { seat_id: string; released_at: string | null; seats: Relation<{ row_number: number; seat_number: number }> }
export interface TicketReservation {
  id: string
  total_price: number
  status: 'confirmed' | 'cancelled'
  created_at: string
  showtimes: Relation<TicketShowtime>
  reserved_seats: ReservedSeat[]
}

export function relationOne<T>(value: Relation<T> | undefined): T | null {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}

export async function loadProgramme(kind: HallKind): Promise<PublicShowtime[]> {
  const [shows, times, halls] = await Promise.all([loadShows(), loadShowtimes(), loadHalls()])
  const now = Date.now()
  const result: PublicShowtime[] = []
  const showMap = new Map(shows.map(s => [s.id, s]))
  const hallMap = new Map(halls.map(h => [h.id, h]))
  for (const time of times) {
    if (time.kind !== kind || !time.is_published || time.status !== 'scheduled' || new Date(time.starts_at).getTime() <= now) continue
    const show = showMap.get(time.show_id)
    const hall = hallMap.get(time.hall_id)
    if (show?.is_published && show.kind === kind && hall?.is_active && hall.kind === kind) result.push({ time, show, hall })
  }
  return result
}

export async function loadSeatPage(showtimeId: string, rowFrom: number, rowTo: number, columnFrom: number, columnTo: number): Promise<Seat[]> {
  const { data, error } = await supabase.rpc('get_showtime_seats', {
    p_showtime_id: showtimeId, p_row_from: rowFrom, p_row_to: rowTo,
    p_column_from: columnFrom, p_column_to: columnTo
  })
  if (error) throw error
  if (!Array.isArray(data)) throw new Error('Seat map response unavailable.')
  return data as Seat[]
}

export async function bookSeats(showtimeId: string, seatIds: string[], total: number): Promise<TicketReceipt> {
  const { data, error } = await supabase.rpc('book_showtime_seats', {
    p_showtime_id: showtimeId, p_seat_ids: seatIds, p_expected_total: total
  })
  if (error) throw error
  const receipt = data as TicketReceipt | null
  if (!receipt?.reservation_id || receipt.status !== 'confirmed') {
    throw new Error('Booking reference not received. Check your account before trying again.')
  }
  return receipt
}

export async function loadMyTickets(userId: string, page: number, pageSize = 10) {
  const { data, error, count } = await supabase.from('ticket_reservations')
    .select('id,total_price,status,created_at,showtimes(starts_at,ends_at,shows(title,kind),halls(name)),reserved_seats(seat_id,released_at,seats(row_number,seat_number))', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false }).order('id')
    .range(page * pageSize, (page + 1) * pageSize - 1)
  if (error) throw error
  return { rows: (data ?? []) as unknown as TicketReservation[], count: count ?? 0 }
}
