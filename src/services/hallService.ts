import { supabase } from '../lib/supabase'

export type HallKind = 'cinema' | 'theatre'
export interface Hall {
  id: string
  name: string
  kind: HallKind
  row_count: number
  seats_per_row: number
  is_active: boolean
  created_at: string
}

export interface HallInput {
  id: string | null
  name: string
  kind: HallKind
  rows: number
  columns: number
  active: boolean
}

export async function loadHalls(): Promise<Hall[]> {
  const all: Hall[] = []
  const size = 100
  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabase.from('halls')
      .select('id,name,kind,row_count,seats_per_row,is_active,created_at')
      .order('name').order('id')
      .range(offset, offset + size - 1)
    if (error) throw error
    const rows = (data ?? []) as Hall[]
    all.push(...rows)
    if (rows.length < size) return all
  }
}

export async function saveHall(hall: HallInput): Promise<string> {
  const { data, error } = await supabase.rpc('admin_save_hall', {
    p_hall_id: hall.id,
    p_name: hall.name.trim(),
    p_kind: hall.kind,
    p_rows: hall.rows,
    p_columns: hall.columns,
    p_active: hall.active
  })
  if (error) throw error
  if (typeof data !== 'string' || !data) {
    throw new Error('Hall reference not received. Refresh your halls before retrying.')
  }
  return data
}

export async function hallSeatCount(hallId: string): Promise<number | null> {
  const { count, error } = await supabase.from('seats')
    .select('id', { count: 'exact', head: true }).eq('hall_id', hallId)
  if (error) throw error
  return count
}

export function rowLabel(row: number): string {
  let output = ''
  while (row > 0) {
    row -= 1
    output = String.fromCharCode(65 + row % 26) + output
    row = Math.floor(row / 26)
  }
  return output
}
