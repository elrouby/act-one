import { supabase } from '../lib/supabase'
import type { HallKind } from './hallService'

type Relation<T> = T | T[] | null
type Customer = { full_name: string | null; phone: string | null }
type TicketTime = {
  starts_at: string; ends_at: string; kind: HallKind; status: string
  shows: Relation<{ title: string }>
  halls: Relation<{ name: string }>
}
type BookedSeat = {
  seat_id: string; unit_price: number; released_at: string | null
  seats: Relation<{ row_number: number; seat_number: number }>
}
export interface AdminTicket {
  id: string; user_id: string; showtime_id: string; total_price: number
  status: 'confirmed' | 'cancelled'; created_at: string
  profiles: Relation<Customer>
  showtimes: Relation<TicketTime>
  reserved_seats: BookedSeat[]
}

export function one<T>(value: Relation<T> | undefined): T | null {
  return Array.isArray(value) ? value[0] ?? null : value ?? null
}

export async function loadAdminTickets(): Promise<AdminTicket[]> {
  const result: AdminTicket[] = []
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from('ticket_reservations')
      .select('id,user_id,showtime_id,total_price,status,created_at,profiles(full_name,phone),showtimes(starts_at,ends_at,kind,status,shows(title),halls(name)),reserved_seats(seat_id,unit_price,released_at,seats(row_number,seat_number))')
      .order('created_at', { ascending: false }).order('id')
      .range(offset, offset + 99)
    if (error) throw error
    const rows = (data ?? []) as unknown as AdminTicket[]
    result.push(...rows)
    if (rows.length < 100) return result
  }
}

export async function cancelAdminTicket(id: string): Promise<number> {
  const { data, error } = await supabase.rpc('admin_cancel_ticket', { p_ticket_id: id })
  if (error) throw error
  if (data === null || !Number.isFinite(Number(data))) throw new Error('Cancellation result unavailable. Refresh before retrying.')
  return Number(data)
}
