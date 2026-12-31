import { supabase } from '../lib/supabase'

const bucket = 'show-posters'
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
}
const maxBytes = 5 * 1024 * 1024

export function validatePoster(file: File) {
  if (!extensions[file.type]) throw new Error('Choose a JPG, PNG or WebP image.')
  if (!file.size || file.size > maxBytes) throw new Error('Choose an image smaller than or equal to 5 MB.')
}

export async function uploadPoster(file: File): Promise<string> {
  validatePoster(file)
  const path = 'posters/' + crypto.randomUUID() + '.' + extensions[file.type]
  const storage = supabase.storage.from(bucket)
  const { error } = await storage.upload(path, file, {
    contentType: file.type, cacheControl: '3600', upsert: false
  })
  if (error) throw error
  return storage.getPublicUrl(path).data.publicUrl
}
