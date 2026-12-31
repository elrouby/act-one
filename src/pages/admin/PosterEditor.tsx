import { useEffect, useState } from 'react'
import { ImagePlus, Trash2, Film } from 'lucide-react'
import { validatePoster } from '../../services/posterService'

function validHttps(value: string) {
  try { return new URL(value.trim()).protocol === 'https:' } catch { return false }
}

function Preview({ src }: { src: string }) {
  const [failed, setFailed] = useState(false)
  return src && !failed
    ? <img src={src} className="poster-editor-image" alt="Poster preview" onError={() => setFailed(true)}/>
    : <div className="poster-editor-placeholder"><Film size={30}/><span>{failed?'Image unavailable':'No poster'}</span></div>
}

export default function PosterEditor({ url, file, onUrl, onFile, onError }: {
  url: string; file: File | null; onUrl: (url: string) => void
  onFile: (file: File | null) => void; onError: (text: string) => void
}) {
  const [local, setLocal] = useState('')
  useEffect(() => {
    if (!file) { setLocal(''); return }
    const objectUrl = URL.createObjectURL(file)
    setLocal(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  const src = file ? local : validHttps(url) ? url.trim() : ''

  return <div className="poster-editor admin-form-wide">
    <div className="poster-editor-visual"><Preview key={src} src={src}/></div>
    <div className="poster-editor-controls">
      <h3>Movie or performance poster</h3>
      <p className="admin-small">Upload JPG, PNG or WebP up to 5 MB. A 2:3 portrait image works best.</p>
      <label className="poster-upload-label"><ImagePlus size={20}/> Choose poster image
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
          const next = event.target.files?.[0]
          event.currentTarget.value = ''
          if (!next) return
          try { validatePoster(next); onFile(next); onError('') }
          catch (err) { onError(err instanceof Error ? err.message : 'Invalid file') }
        }}/>
      </label>
      {file && <p className="admin-small">Selected: {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</p>}
      <label>Or paste a public HTTPS image URL
        <input type="url" placeholder="https://..." value={url} disabled={!!file} onChange={e => {onUrl(e.target.value);onError('')}}/>
      </label>
      {file && <button className="admin-button admin-secondary" type="button" onClick={() => {onFile(null);onError('')}}>Discard selected file</button>}
      {(file || url) && <button className="admin-button admin-danger" type="button" onClick={() => {onFile(null);onUrl('');onError('')}}><Trash2 size={16}/> Remove poster</button>}
      <p className="admin-small">The poster is changed only when you save the show.</p>
    </div>
  </div>
}
