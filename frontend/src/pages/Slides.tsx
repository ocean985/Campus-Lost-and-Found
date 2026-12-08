import { ArrowLeft, ArrowRight, Download } from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

// One entry per slide image in public/deck/ (01.webp, 02.webp, ...). The text is the slide's
// alt text, so each slide is described to screen readers and shown under the slide.
const SLIDES = [
  'Lost it? Found it? Campus Lost & Found, CS 315 final project',
  'Who presents what: Betel, Saron, Ocean, Tutu and Eyael',
  'The problem: lost items end up scattered across front desks, group chats and flyers',
  'Our idea: one searchable database, with the landing page',
  'What it does: log, records, search and filter, edit, mark as claimed, delete',
  'A ticket’s life: logged, open, claimed',
  'The user’s manual: four use cases, step by step',
  'Architecture: React, Flask and SQLite, talking JSON',
  'The REST API: every feature is a CRUD call',
  'Validation: checked in the browser and again in Flask',
  'The Records page and the ticket panel',
  'Phones, keyboards and the 3D campus map',
  'Live demo: the eight steps',
  'Testing: 31 pytest, 110 Postman checks, 13 Vitest, 15 Playwright tests',
  'Results: what we delivered',
  'How we worked, and our use of AI',
  'Questions?',
]

const src = (i: number) => `/deck/${String(i + 1).padStart(2, '0')}.webp`

// /slides — the final presentation, one slide at a time. Previous/Next buttons, arrow keys
// and swiping move between slides; the slide number is kept in the URL (?s=3) so it can be shared.
export default function Slides() {
  const [params, setParams] = useSearchParams()
  const last = SLIDES.length - 1
  const raw = Number(params.get('s'))
  const index = Number.isInteger(raw) && raw >= 1 ? Math.min(raw, SLIDES.length) - 1 : 0
  const touchX = useRef<number | null>(null)

  // Moves to slide i (0-based), clamped to the deck, without adding a history entry per click.
  const go = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(last, i))
      setParams(next === 0 ? {} : { s: String(next + 1) }, { replace: true })
    },
    [last, setParams],
  )

  useEffect(() => {
    document.title = `Slide ${index + 1} of ${SLIDES.length} · Campus Lost & Found`
  }, [index])

  // Keyboard: arrows, Page Up/Down and space move; Home and End jump to the first and last slide.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      // Space on a focused button or link should press it, not also turn the page.
      if (e.key === ' ' && e.target instanceof HTMLElement && e.target.closest('button, a')) return
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) go(index + 1)
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) go(index - 1)
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(last)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index, last])

  // Preloads the next slide so clicking Next shows it straight away.
  useEffect(() => {
    if (index < last) new Image().src = src(index + 1)
  }, [index, last])

  return (
    <div className="deck-page">
      <div className="deck-head">
        <h1>Project slides</h1>
        <a className="btn" href="/slides.pdf" target="_blank" rel="noopener">
          <Download size={16} aria-hidden="true" /> PDF
        </a>
      </div>

      <figure
        className="deck-stage"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 50) go(dx < 0 ? index + 1 : index - 1)
        }}
      >
        <img src={src(index)} alt={SLIDES[index]} width={1600} height={900} />
        <figcaption aria-live="polite">
          <span className="deck-count">{index + 1} / {SLIDES.length}</span> {SLIDES[index]}
        </figcaption>
      </figure>

      <div className="deck-nav">
        <button type="button" className="btn btn-lg" onClick={() => go(index - 1)} disabled={index === 0}>
          <ArrowLeft size={18} aria-hidden="true" /> Previous
        </button>
        <div className="deck-dots" aria-hidden="true">
          {SLIDES.map((_, i) => (
            <span key={i} className={i === index ? 'on' : undefined} />
          ))}
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => go(index + 1)} disabled={index === last}>
          Next <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
      <p className="deck-hint">Tip: use the arrow keys, or swipe on a phone.</p>
    </div>
  )
}
