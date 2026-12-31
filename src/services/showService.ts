import { supabase } from '../lib/supabase'
import type { HallKind } from './hallService'

export interface Show {
  id: string
  title: string
  kind: HallKind
  description: string | null
  image_url: string | null
  genre: string | null
  duration_minutes: number
  is_published: boolean
  created_at: string
}

export interface Showtime {
  id: string
  show_id: string
  hall_id: string
  kind: HallKind
  starts_at: string
  ends_at: string
  standard_price: number
  vip_price: number
  status: 'scheduled' | 'cancelled' | 'completed'
  is_published: boolean
  created_at: string
}

export async function loadShows(): Promise<Show[]> {
  const result: Show[] = []
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from('shows')
      .select('id,title,kind,description,image_url,genre,duration_minutes,is_published,created_at')
      .order('title').order('id').range(offset, offset + 99)
    if (error) throw error
    const rows = (data ?? []) as Show[]
    result.push(...rows)
    if (rows.length < 100) return result
  }
}

export async function loadShowtimes(): Promise<Showtime[]> {
  const result: Showtime[] = []
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from('showtimes')
      .select('id,show_id,hall_id,kind,starts_at,ends_at,standard_price,vip_price,status,is_published,created_at')
      .order('starts_at').order('id').range(offset, offset + 99)
    if (error) throw error
    const rows = (data ?? []) as Showtime[]
    result.push(...rows)
    if (rows.length < 100) return result
  }
}

export async function saveShow(input: {
  id: string | null; title: string; kind: HallKind; description: string; imageUrl: string; genre: string; duration: number; published: boolean
}) {
  const { data, error } = await supabase.rpc('admin_save_show', {
    p_id: input.id, p_title: input.title.trim(), p_kind: input.kind,
    p_description: input.description.trim() || null,
    p_image_url: input.imageUrl.trim() || null,
    p_genre: input.genre.trim() || null,
    p_duration: input.duration, p_published: input.published
  })
  if (error) throw error
  if (typeof data !== 'string' || !data) throw new Error('Show reference not returned. Refresh before retrying.')
  return data
}

export async function saveShowtime(input: {
  id: string | null; showId: string; hallId: string; startsAt: string;
  standard: number; vip: number; published: boolean
}) {
  const { data, error } = await supabase.rpc('admin_save_showtime', {
    p_id: input.id, p_show_id: input.showId, p_hall_id: input.hallId,
    p_starts_at: input.startsAt, p_standard_price: input.standard,
    p_vip_price: input.vip, p_published: input.published
  })
  if (error) throw error
  if (typeof data !== 'string' || !data) throw new Error('Showtime reference not returned. Refresh before retrying.')
  return data
}

const cairoFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
})
export function cairoInput(date: Date | string) {
  const parts = cairoFormatter.formatToParts(date instanceof Date ? date : new Date(date))
  const part = (name: string) => parts.find(p => p.type === name)?.value ?? ''
  return part('year') + '-' + part('month') + '-' + part('day') + 'T' + part('hour') + ':' + part('minute')
}

// Resolve a chosen Cairo wall time against IANA timezone rules.
// Reject nonexistent or ambiguous local times at daylight-saving transitions.
export function cairoToIso(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) throw new Error('Choose a valid date and time.')
  const [, y, m, d, h, min] = match
  const initial = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(h), Number(min))
  const matches: string[] = []
  for (const offsetMinutes of [120, 180]) {
    const candidate = new Date(initial - offsetMinutes * 60000)
    if (cairoInput(candidate) === value) matches.push(candidate.toISOString())
  }
  if (matches.length !== 1) throw new Error('That Cairo time is invalid or ambiguous due to a clock change. Choose another time.')
  return matches[0]
}

export function cairoDisplay(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short'
  })
}
