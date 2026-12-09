import { ArrowLeft, ArrowRight, Download, Play, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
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

// /slides — the final presentation. The current slide fills the page; Present shows it full
// screen like a slideshow; the grid below shows every slide. Buttons, arrow keys and swiping
// move between slides, and the slide number is kept in the URL (?s=3) so it can be shared.
export default function Slides() {
  const [params, setParams] = useSearchParams()
  const last = SLIDES.length - 1
  const raw = Number(params.get('s'))
  const index = Number.isInteger(raw) && raw >= 1 ? Math.min(raw, SLIDES.length) - 1 : 0
  const [presenting, setPresenting] = useState(false)
  const showRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLElement>(null)
  const touchX = useRef<number | null>(null)

  // Moves to slide i (0-based), clamped to the deck, without adding a history entry per click.
  const go = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(last, i))
      setParams(next === 0 ? {} : { s: String(next + 1) }, { replace: true })
    },
    [last, setParams],
  )

  // Opens the slideshow: a full-window layer, made truly full screen where the browser allows it.
  function startShow() {
    setPresenting(true)
  }

  // Closes the slideshow and leaves browser full screen if it was on.
  const stopShow = useCallback(() => {
    setPresenting(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [])

  useEffect(() => {
    if (!presenting) return
    showRef.current?.focus()
    showRef.current?.requestFullscreen?.().catch(() => {})
    // Pressing Esc in browser full screen exits it without a key event, so close the show too.
    const onChange = () => { if (!document.fullscreenElement) setPresenting(false) }
    document.addEventListener('fullscreenchange', onChange)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      document.body.style.overflow = ''
    }
  }, [presenting])

  useEffect(() => {
    document.title = `Slide ${index + 1} of ${SLIDES.length} · Campus Lost & Found`
  }, [index])

  // Keyboard: arrows, Page Up/Down and space move; Home and End jump to the first and last slide;
  // F starts the slideshow and Esc ends it.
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
      else if (e.key === 'Escape' && presenting) stopShow()
      else if ((e.key === 'f' || e.key === 'F') && !presenting) startShow()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index, last, presenting, stopShow])

  // Preloads the next slide so clicking Next shows it straight away.
  useEffect(() => {
    if (index < last) new Image().src = src(index + 1)
  }, [index, last])

  // Swipe left or right on a phone to change slides.
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touchX.current === null) return
      const dx = e.changedTouches[0].clientX - touchX.current
      touchX.current = null
      if (Math.abs(dx) > 50) go(dx < 0 ? index + 1 : index - 1)
    },
  }

  return (
    <div className="deck-page">
      <div className="deck-head">
        <h1>Project slides</h1>
        <div className="btn-row">
          <a className="btn" href="/slides.pdf" target="_blank" rel="noopener">
            <Download size={16} aria-hidden="true" /> PDF
          </a>
          <button type="button" className="btn btn-primary" onClick={startShow}>
            <Play size={16} aria-hidden="true" /> Present
          </button>
        </div>
      </div>

      <figure ref={stageRef} className="deck-stage" {...swipe}>
        <img src={src(index)} alt={SLIDES[index]} width={1600} height={900} />
        <figcaption aria-live="polite">
          <span className="deck-count">{index + 1} / {SLIDES.length}</span> {SLIDES[index]}
        </figcaption>
      </figure>

      <div className="deck-nav">
        <button type="button" className="btn btn-lg" onClick={() => go(index - 1)} disabled={index === 0}>
          <ArrowLeft size={18} aria-hidden="true" /> Previous
        </button>
        <p className="deck-hint">Arrow keys or swipe to move · F to present</p>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => go(index + 1)} disabled={index === last}>
          Next <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>

      <section className="deck-all" aria-labelledby="deck-all-title">
        <h2 id="deck-all-title">All slides</h2>
        <ol className="deck-grid">
          {SLIDES.map((title, i) => (
            <li key={i}>
              <button
                type="button"
                className="deck-thumb"
                aria-current={i === index ? 'true' : undefined}
                aria-label={`Slide ${i + 1}: ${title}`}
                onClick={() => {
                  go(i)
                  stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              >
                <img src={src(i)} alt="" loading="lazy" width={1600} height={900} />
                <span>{i + 1}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {presenting && (
        <div
          ref={showRef}
          className="deck-show"
          role="dialog"
          aria-modal="true"
          aria-label={`Slideshow, slide ${index + 1} of ${SLIDES.length}`}
          tabIndex={-1}
          {...swipe}
        >
          <img src={src(index)} alt={SLIDES[index]} />
          {/* Click the left third to go back, anywhere else to go forward. */}
          <button type="button" className="deck-show-zone prev" aria-label="Previous slide" onClick={() => go(index - 1)} />
          <button type="button" className="deck-show-zone next" aria-label="Next slide" onClick={() => go(index + 1)} />
          <span className="deck-show-count" aria-live="polite">{index + 1} / {SLIDES.length}</span>
          <button type="button" className="deck-show-exit" onClick={stopShow}>
            <X size={18} aria-hidden="true" /> Exit
          </button>
        </div>
      )}
    </div>
  )
}
