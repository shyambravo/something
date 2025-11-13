import { useLocation, Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'

export default function ViewerPage() {
  const { state } = useLocation()
  const containerRef = useRef(null)
  const html = state?.html || ''

  // Inject HTML into an isolated iframe
  useEffect(() => {
    const host = containerRef.current
    if (!host) return

    // Clear and create iframe
    host.innerHTML = ''
    const iframe = document.createElement('iframe')
    iframe.style.width = '100%'
    iframe.style.height = '100%'
    iframe.style.border = '0'
    iframe.style.display = 'block'
    host.appendChild(iframe)

    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (doc) {
      doc.open()
      doc.write(
        html ||
          '<!doctype html><html><body style="font-family:sans-serif;padding:20px;background:#fff;color:#111">No HTML received.</body></html>'
      )
      doc.close()
    }
  }, [html])

  const openInNewTab = () => {
    const w = window.open()
    if (w && w.document) {
      w.document.open()
      w.document.write(html || '<!doctype html><html><body style="font-family:sans-serif;padding:20px">No HTML received.</body></html>')
      w.document.close()
    }
  }

  const copyHtml = async () => {
    try {
      await navigator.clipboard.writeText(html || '')
      alert('HTML copied to clipboard')
    } catch {
      alert('Failed to copy HTML')
    }
  }

  const downloadHtml = () => {
    const blob = new Blob([html || ''], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'simulator.html'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.brand}>
          <span style={styles.logoDot} />
        </div>
        <div style={styles.actions}>
          <button onClick={openInNewTab} style={styles.btn}>Open in new tab</button>
          <button onClick={copyHtml} style={styles.btn}>Copy HTML</button>
          <button onClick={downloadHtml} style={styles.btnPrimary}>Download</button>
          <Link to="/" style={styles.link}>← Start over</Link>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.panel}>
          <div style={styles.panelHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <strong>Simulator Output</strong>
              <span style={styles.pill}>{html ? 'Loaded' : 'Empty'}</span>
              {html ? <span style={styles.meta}>{`${(new Blob([html]).size/1024).toFixed(1)} KB`}</span> : null}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={styles.hint}>Tip: use the toolbar inside the simulation if provided.</span>
            </div>
          </div>
          <div ref={containerRef} style={styles.viewer} />
        </div>
      </main>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    width: '90vw',
    background: 'radial-gradient(1200px 600px at 50% -10%, #4361ee22, transparent 60%), linear-gradient(180deg, #0b1220 0%, #0d1425 100%)',
    color: '#e8eeff'
  },
  header: {
    height: 60, display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', padding: '0 18px',
    borderBottom: '1px solid #1b2747'
  },
  brand: { display: 'flex', alignItems: 'center', gap: 10 },
  logoDot: {
    width: 10, height: 10, borderRadius: 20,
    background: 'linear-gradient(45deg,#66e3ff,#5b8cff)'
  },
  brandText: { fontWeight: 700, letterSpacing: 0.4 },
  actions: { display: 'flex', alignItems: 'center', gap: 10 },
  link: { color: '#a5b9ff', textDecoration: 'none', fontSize: 14 },
  main: { padding: 0 },
  panel: {
    height: 'calc(100vh - 60px)',
    background: 'linear-gradient(180deg,#0e162b 0%, #0c1428 100%)',
    border: 'none',
    borderRadius: 0,
    display: 'flex',
    flexDirection: 'column'
  },
  panelHeader: {
    height: 44, display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', padding: '0 12px',
    borderBottom: '1px solid #1b2747'
  },
  viewer: { flex: 1, width: '80vw', backgroundColor: '#0a1020', overflow: 'auto' },
  btn: {
    padding: '6px 10px',
    border: '1px solid #2a3f7a',
    background: '#12204a',
    color: '#cfe0ff',
    borderRadius: 8,
    cursor: 'pointer'
  },
  btnPrimary: {
    padding: '6px 10px',
    border: '1px solid #3f72ff',
    background: 'linear-gradient(180deg,#6690ff,#3f72ff)',
    color: '#fff',
    borderRadius: 8,
    cursor: 'pointer'
  },
  pill: {
    padding: '2px 8px',
    borderRadius: 999,
    background: '#13204a',
    border: '1px solid #2a3f7a',
    fontSize: 11,
    color: '#9fb6ff'
  },
  meta: { fontSize: 12, color: '#9fb6ff' },
  hint: { fontSize: 12, color: '#8aa0ff' }
}


