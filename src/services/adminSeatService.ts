import { supabase } from '../lib/supabase'

export type SeatType = 'standard' | 'vip'
export interface ConfigSeat {
  id: string
  hall_id: string
  row_number: number
  seat_number: number
  seat_type: SeatType
  is_enabled: boolean
}
export interface SeatRange {
  rowFrom: number; rowTo: number; columnFrom: number; columnTo: number
}

export async function loadConfigSeats(hallId: string, range: SeatRange): Promise<ConfigSeat[]> {
  const { data, error } = await supabase.from('seats')
    .select('id,hall_id,row_number,seat_number,seat_type,is_enabled')
    .eq('hall_id', hallId)
    .gte('row_number', range.rowFrom).lte('row_number',range.rowTo)
    .gte('seat_number', range.columnFrom).lte('seat_number',range.columnTo)
    .order('row_number').order('seat_number')
  if (error) throw error
  return (data ?? []) as ConfigSeat[]
}

export async function configureSeats(hallId: string, ids: string[] | null, range: SeatRange | null, type: SeatType | null, enabled: boolean | null) {
  const { data, error } = await supabase.rpc('admin_configure_seats', {
    p_hall_id: hallId, p_seat_ids: ids,
    p_row_from: range?.rowFrom ?? null, p_row_to:range?.rowTo ?? null,
    p_column_from:range?.columnFrom ?? null, p_column_to:range?.columnTo ?? null,
    p_seat_type: type, p_enabled: enabled
  })
  if (error) throw error
  if (data === null || !Number.isFinite(Number(data))) throw new Error('Update result unavailable. Refresh the seat map before retrying.')
  return String(data)
}
