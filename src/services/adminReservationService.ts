import { supabase } from '../lib/supabase'

export type ReservationStatus = 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'rejected' | 'cancelled'
type Customer = { full_name: string | null; phone: string | null }
type RoomInfo = { name: string; room_number: string }

export interface AdminReservation {
  id: string
  user_id: string
  room_id: string
  check_in: string
  check_out: string
  guests: number
  total_price: number
  status: ReservationStatus
  created_at: string
  profiles: Customer | Customer[] | null
  rooms: RoomInfo | RoomInfo[] | null
}

export function firstRelation<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? value[0] ?? null : value
}

export async function loadAdminReservations(): Promise<AdminReservation[]> {
  const result: AdminReservation[] = []
  const pageSize = 100
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('reservations')
      .select('id,user_id,room_id,check_in,check_out,guests,total_price,status,created_at,profiles(full_name,phone),rooms(name,room_number)')
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + pageSize - 1)
    if (error) throw error
    const rows = (data ?? []) as unknown as AdminReservation[]
    result.push(...rows)
    if (rows.length < pageSize) return result
  }
}

export async function updateAdminReservation(id: string, status: ReservationStatus) {
  const { error } = await supabase.rpc('admin_update_reservation', {
    p_reservation_id: id,
    p_new_status: status
  })
  if (error) throw error
}
