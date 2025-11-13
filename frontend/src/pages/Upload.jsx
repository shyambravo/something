import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

export default function UploadPage() {
  const navigate = useNavigate()
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  const onSelect = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setError('')
    setFile(f)
    const url = URL.createObjectURL(f)
    setPreview(url)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!file) {
      setError('Please select an image.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('image', file)
      const res = await fetch('http://localhost:4000/api/convert-image', {
        method: 'POST',
        body: form
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || 'Conversion failed')
      }
      const html = data?.html || ''
      navigate('/viewer', { state: { html } })
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.heroGlow} />
      <header style={styles.header}>
        <div style={styles.brand}>
          <span style={styles.logoDot} />
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.card}>
          <h1 style={styles.title}>Convert a floorplan image into a runnable 2D simulator</h1>
          <p style={styles.subtitle}>
            Upload a clear plan image. We’ll generate clean HTML with inline CSS and JS, maintaining dimension ratios.
          </p>

          <form onSubmit={onSubmit} style={styles.form}>
            <div style={styles.drop} onClick={() => inputRef.current?.click()}>
              {preview ? (
                <img src={preview} alt="preview" style={styles.preview} />
              ) : (
                <div style={styles.dropInner}>
                  <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
                    <path d="M12 16V8m0 0l-3 3m3-3l3 3" stroke="#5b8cff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <rect x="3" y="4" width="18" height="14" rx="3" stroke="#8aa8ff" strokeWidth="1.5"/>
                  </svg>
                  <div style={{ height: 8 }} />
                  <span style={styles.dropText}>Click to choose an image</span>
                  <span style={styles.dropHelp}>JPG, PNG (max ~20MB)</span>
                </div>
              )}
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                onChange={onSelect}
                style={{ display: 'none' }}
              />
            </div>

            <button type="submit" disabled={loading || !file} style={{ ...styles.button, opacity: loading || !file ? 0.7 : 1 }}>
              {loading ? 'Converting…' : 'Generate Simulator'}
            </button>
          </form>

          {error ? <div style={styles.error}>{error}</div> : null}

          <div style={styles.tip}>
            Pro tip: Use high-resolution plans for best geometry fidelity.
          </div>
        </div>
      </main>

      <footer style={styles.footer}>
        {/* <span>© {new Date().getFullYear()} DXF Converter • Virtual Architecture</span> */}
      </footer>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'radial-gradient(1200px 600px at 50% -10%, #c6d6ff33, transparent 60%) , linear-gradient(180deg, #0b1220 0%, #0e1322 60%, #0b1220 100%)',
    color: '#e8eeff',
    position: 'relative'
  },
  heroGlow: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(900px 400px at 50% 0%, #4c6fff22, transparent 70%)',
    pointerEvents: 'none'
  },
  header: {
    height: 64,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    position: 'relative'
  },
  brand: { display: 'flex', alignItems: 'center', gap: 10 },
  logoDot: {
    width: 12, height: 12, borderRadius: 20,
    background: 'conic-gradient(from 0deg, #6aa0ff, #73ffd5, #6aa0ff)'
  },
  brandText: { fontWeight: 700, letterSpacing: 0.4 },
  link: { color: '#a5b9ff', textDecoration: 'none', fontSize: 14 },
  main: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px'
  },
  card: {
    width: 'min(980px, 100%)',
    background: 'linear-gradient(180deg, #0e162b 0%, #0b1220 100%)',
    border: '1px solid #1a2440',
    borderRadius: 16,
    padding: '28px 28px 20px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.35)'
  },
  title: {
    margin: '4px 0 6px',
    fontSize: 28,
    fontWeight: 800,
    letterSpacing: 0.2
  },
  subtitle: {
    margin: 0,
    color: '#b5c7ff',
    maxWidth: 820,
    lineHeight: 1.4
  },
  form: { marginTop: 20, display: 'grid', gap: 16 },
  drop: {
    position: 'relative',
    width: '100%',
    minHeight: 260,
    borderRadius: 14,
    background: '#0a1020',
    border: '1px dashed #284273',
    display: 'grid',
    placeItems: 'center',
    overflow: 'hidden',
    cursor: 'pointer'
  },
  dropInner: { display: 'grid', placeItems: 'center', color: '#b8c8ff' },
  dropText: { fontSize: 16, fontWeight: 600 },
  dropHelp: { fontSize: 12, color: '#93a6de', marginTop: 2 },
  preview: { width: '100%', height: '100%', objectFit: 'contain', background: '#000' },
  button: {
    height: 44,
    borderRadius: 10,
    border: '1px solid #355aa8',
    background: 'linear-gradient(180deg, #5885ff, #3a6cff)',
    color: '#fff',
    fontWeight: 700,
    letterSpacing: 0.3,
    cursor: 'pointer'
  },
  error: {
    marginTop: 8,
    padding: '10px 12px',
    borderRadius: 8,
    background: '#2b1020',
    border: '1px solid #6a204a',
    color: '#ffb4d1',
    fontSize: 13
  },
  tip: { marginTop: 10, fontSize: 12, color: '#9fb3ff' },
  footer: {
    height: 52,
    borderTop: '1px solid #121a2e',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#98a7d5',
    fontSize: 12
  }
}


