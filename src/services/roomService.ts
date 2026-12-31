import { supabase } from '../lib/supabase'

export interface RoomType {
  id: number
  name: string
}

export interface RoomImage {
  id: string
  image_url: string
  is_primary: boolean | null
}

export interface Room {
  id: string
  room_number: string
  name: string
  room_type_id: number
  description: string | null
  price_per_night: number
  max_guests: number
  floor: number | null
  amenities: string[] | null
  status: 'active' | 'maintenance'
  is_published: boolean
  room_images: RoomImage[]
}

export interface RoomInput {
  room_number: string
  name: string
  room_type_id: number
  description: string | null
  price_per_night: number
  max_guests: number
  floor: number | null
  amenities: string[]
  status: 'active' | 'maintenance'
  is_published: boolean
}

const bucket = 'hotel-images'
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
}

export function validateRoomImages(files: File[]) {
  for (const file of files) {
    if (!extensions[file.type]) throw new Error(file.name + ': choose a JPG, PNG or WebP image.')
    if (file.size > 5 * 1024 * 1024) throw new Error(file.name + ': maximum size is 5 MB.')
  }
}

export async function loadRoomTypes(): Promise<RoomType[]> {
  const { data, error } = await supabase.from('room_types').select('id,name').order('id')
  if (error) throw error
  return (data ?? []) as RoomType[]
}

export async function loadRooms(publishedOnly = false): Promise<Room[]> {
  const rooms: Room[] = []
  const pageSize = 100
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from('rooms')
      .select('id,room_number,name,room_type_id,description,price_per_night,max_guests,floor,amenities,status,is_published,room_images(id,image_url,is_primary)')
    if (publishedOnly) query = query.eq('is_published', true).eq('status', 'active')
    const { data, error } = await query
      .order('room_number').order('id')
      .range(offset, offset + pageSize - 1)
    if (error) throw error
    const batch = (data ?? []) as unknown as Room[]
    rooms.push(...batch)
    if (batch.length < pageSize) break
  }
  return rooms
}

export async function saveRoom(input: RoomInput, roomId?: string): Promise<string> {
  const query = roomId
    ? supabase.from('rooms').update(input).eq('id', roomId)
    : supabase.from('rooms').insert(input)
  const { data, error } = await query.select('id').single()
  if (error) throw error
  if (!data?.id) throw new Error('The room could not be saved.')
  return data.id as string
}

export async function uploadRoomImage(roomId: string, file: File, primary: boolean) {
  validateRoomImages([file])
  const path = 'rooms/' + roomId + '/' + crypto.randomUUID() + '.' + extensions[file.type]
  const store = supabase.storage.from(bucket)
  const { error: uploadError } = await store.upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type
  })
  if (uploadError) throw uploadError
  const { data } = store.getPublicUrl(path)
  const { error: insertError } = await supabase.from('room_images').insert({
    room_id: roomId,
    image_url: data.publicUrl,
    is_primary: primary
  })
  if (insertError) {
    const { error: cleanupError } = await store.remove([path])
    if (cleanupError) throw new Error(insertError.message + ' An uploaded file may need manual cleanup.')
    throw insertError
  }
}

function storagePath(roomId: string, imageUrl: string): string | null {
  const base = supabase.storage.from(bucket).getPublicUrl('').data.publicUrl
  try {
    const actual = new URL(imageUrl)
    const expected = new URL(base)
    const basePath = expected.pathname.replace(/\/$/, '') + '/'
    if (actual.origin !== expected.origin || !actual.pathname.startsWith(basePath)) return null
    const path = decodeURIComponent(actual.pathname.slice(basePath.length))
    const prefix = 'rooms/' + roomId + '/'
    if (!path.startsWith(prefix) || path.slice(prefix.length).includes('/')) return null
    return path
  } catch {
    return null
  }
}

async function deleteImageFiles(roomId: string, images: RoomImage[]) {
  const paths = images.map(image => storagePath(roomId, image.image_url)).filter((path): path is string => path !== null)
  if (!paths.length) return
  const { error } = await supabase.storage.from(bucket).remove(paths)
  if (error) throw error
}

export async function removeRoomImage(roomId: string, image: RoomImage) {
  const { error } = await supabase.from('room_images').delete()
    .eq('room_id', roomId).eq('id', image.id).select('id').single()
  if (error) throw error
  try {
    await deleteImageFiles(roomId, [image])
  } catch {
    return 'Image removed from the room, but the storage file could not be deleted.'
  }
  return ''
}

export async function deleteRoom(room: Room) {
  const { error } = await supabase.from('rooms').delete()
    .eq('id', room.id).select('id').single()
  if (error) {
    if (error.code === '23503') throw new Error('This room has reservation records. Hide it or mark it as maintenance instead.')
    throw error
  }
  try {
    await deleteImageFiles(room.id, room.room_images ?? [])
  } catch {
    return 'Room deleted, but some stored photos may need manual cleanup.'
  }
  return ''
}
