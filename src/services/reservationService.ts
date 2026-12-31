import { supabase } from '../lib/supabase'

export interface BookingInput {
  roomId: string
  checkIn: string
  checkOut: string
  guests: number
}

export interface RoomQuote {
  available: boolean
  nights: number
  price_per_night: number
  total_price: number
}

export interface Reservation {
  id: string
  room_id: string
  check_in: string
  check_out: string
  guests: number
  total_price: number
  status: string
  created_at: string
  rooms: { name: string; room_number: string } | { name: string; room_number: string }[] | null
}

const rpcArgs = (input: BookingInput) => ({
  p_room_id: input.roomId,
  p_check_in: input.checkIn,
  p_check_out: input.checkOut,
  p_guests: input.guests
})

export function bookingError(error: unknown): string {
  return error && typeof error === 'object' && 'message' in error
    ? String(error.message)
    : 'Unable to reach the reservation service. Please try again.'
}

export async function getRoomQuote(input: BookingInput): Promise<RoomQuote> {
  const { data, error } = await supabase.rpc('hotel_room_quote', rpcArgs(input))
  if (error) throw error
  const quote = data as RoomQuote | null
  if (!quote || typeof quote.available !== 'boolean' || !Number.isFinite(Number(quote.total_price))) {
    throw new Error('Invalid quotation received.')
  }
  return quote
}

export async function reserveRoom(input: BookingInput): Promise<string> {
  const { data, error } = await supabase.rpc('book_hotel_room', rpcArgs(input))
  if (error) throw error
  if (typeof data !== 'string' || !data) throw new Error('Booking reference not received. Check your reservation history.')
  return data
}

export async function loadMyReservations(userId: string, page: number, pageSize = 10) {
  const { data, error, count } = await supabase.from('reservations')
    .select('id,room_id,check_in,check_out,guests,total_price,status,created_at,rooms(name,room_number)', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false }).order('id')
    .range(page * pageSize, (page + 1) * pageSize - 1)
  if (error) throw error
  return { rows: (data ?? []) as unknown as Reservation[], total: count ?? 0 }
}

export function hotelToday() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date())
  const part = (kind: string) => parts.find(p => p.type === kind)?.value ?? ''
  return part('year') + '-' + part('month') + '-' + part('day')
}

export function nextDay(day: string) {
  const date = new Date(day + 'T00:00:00Z')
  if (!Number.isFinite(date.getTime())) return ''
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}

export function formatDate(day: string) {
  const date = new Date(day.slice(0, 10) + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-GB', {
    timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric'
  }) : day
}

export function money(value: number) {
  return Number(value).toLocaleString('en-EG', { maximumFractionDigits: 2 }) + ' EGP'
}
