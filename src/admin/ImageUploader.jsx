// src/admin/ImageUploader.jsx
// When upoading image
//
// const [images, setImages] = useState([])
//<ImageUploader value={images} onChange={setImages} />
//
// Props: max = most images allowed (default 5), label = title above the box 

import { useRef, useState } from 'react'
import { fileToSmallDataUrl } from './imageUtils'
import './ImageUploader.css'

const MAX_TOTAL_CHARS = 850_000

export default function ImageUploader({ value = [], onChange, max = 5, label = 'Photos' }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function addFiles(fileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) return
    setError('')
    setBusy(true)

    const next = [...value]
    for (const file of files) {
      if (next.length >= max) {
        setError(`Only ${max} photos allowed - extra files were skipped.`)
        break
      }
      try {
        const url = await fileToSmallDataUrl(file)
        if (next.reduce((n, u) => n + u.length, 0) + url.length > MAX_TOTAL_CHARS) {
          setError('Photos are too big together - remove one or use smaller photos.')
          break
        }
        next.push(url)
      } catch {
        setError(`Could not read "${file.name}".`)
      }
    }
    onChange(next)
    setBusy(false)
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const remove = (i) => onChange(value.filter((_, idx) => idx !== i))
  const makeCover = (i) => onChange([value[i], ...value.filter((_, idx) => idx !== i)])

  return (
    <div className="imgup">
      <span className="imgup-title">
        {label} ({value.length}/{max})
      </span>

      <div
        className={dragging ? 'imgup-drop dragging' : 'imgup-drop'}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {busy ? 'Processing...' : 'Click or drop photos here'}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = '' // lets you pick the same file again
          }}
        />
      </div>

      {error && <p className="form-error">{error}</p>}

      {value.length > 0 && (
        <ul className="imgup-grid">
          {value.map((url, i) => (
            <li key={i} className="imgup-item">
              <img src={url} alt={`Photo ${i + 1}`} />
              {i === 0 && <span className="imgup-cover">Cover</span>}
              <div className="imgup-actions">
                {i !== 0 && (
                  <button type="button" onClick={() => makeCover(i)}>
                    Make cover
                  </button>
                )}
                <button type="button" onClick={() => remove(i)}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
