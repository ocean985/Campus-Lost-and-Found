import { ArrowLeft, CircleCheck, Mail, Pencil, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/reports'
import { formatDate, formatTimestamp, ticketNo } from '../format'
import type { Report } from '../types'
import CategoryIcon from './CategoryIcon'
import { StatusChip, TypeChip } from './Chips'
import Stamp from './Stamp'

interface Props {
  id: number
  /** called after the record changes so the table and totals refresh */
  onChanged: () => void
  /** link target for closing the panel (keeps the current filters) */
  closeTo: string
  onMissing: () => void
}

const STAMP_HOLD_MS = 650

// The ticket shown beside the Records table: loads one report (GET /api/reports/<id>) and
// offers Email, Edit, Mark as claimed (PATCH) and Delete (DELETE, after a confirm step).
export default function TicketPanel({ id, onChanged, closeTo, onMissing }: Props) {
  const navigate = useNavigate()
  const [report, setReport] = useState<Report | null>(null)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [pressed, setPressed] = useState<'claimed' | 'void' | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let cancelled = false
    setReport(null)
    setLoadError('')
    setConfirming(false)
    setPressed(null)
    setActionError('')
    api
      .get(id)
      .then((r) => !cancelled && setReport(r))
      .catch((err: ApiError) => {
        if (cancelled) return
        if (err.status === 404) onMissing()
        else setLoadError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!report) return
    document.title = `${ticketNo(report.id)} ${report.item_name} · Campus Lost & Found`
    headingRef.current?.focus({ preventScroll: true })
  }, [report?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loadError) {
    return (
      <aside className="ticket ticket-state" aria-label="Ticket">
        <p className="error-text" role="alert">{loadError}</p>
        <Link className="btn" to={closeTo}>Back to records</Link>
      </aside>
    )
  }
  if (!report) {
    return (
      <aside className="ticket ticket-loading" aria-label="Loading ticket" aria-busy="true">
        <div className="skel skel-line w-40" />
        <div className="skel skel-title" />
        <div className="skel skel-line w-80" />
        <div className="skel skel-block" />
      </aside>
    )
  }

  const current = report
  const lost = current.type === 'lost'
  const claimed = current.status === 'claimed'

  async function claim() {
    setBusy(true)
    setActionError('')
    try {
      const updated = await api.claim(current.id)
      setPressed('claimed')
      setReport(updated)
      onChanged()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not mark it claimed.')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    setActionError('')
    try {
      await api.remove(current.id)
      setPressed('void')
      onChanged()
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      setTimeout(
        () => navigate(closeTo, { replace: true, state: { toast: `${ticketNo(current.id)} “${current.item_name}” was deleted.` } }),
        reduce ? 0 : STAMP_HOLD_MS,
      )
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete it.')
      setBusy(false)
    }
  }

  const subject = encodeURIComponent(`${ticketNo(current.id)}: ${current.item_name}`)

  return (
    <aside className={`ticket${pressed === 'void' ? ' is-voided' : ''}`} aria-labelledby="ticket-title">
      <div className="ticket-stub">
        <Link to={closeTo} className="ticket-back"><ArrowLeft size={16} aria-hidden="true" /> Records</Link>
        <div className="ticket-no">
          <span className="sr-only">Ticket </span>{ticketNo(current.id)}
        </div>
        <div className="ticket-chips">
          <TypeChip type={current.type} />
          <StatusChip status={current.status} />
        </div>
        <Link to={closeTo} className="icon-btn ticket-close" aria-label="Close ticket">
          <X size={18} aria-hidden="true" />
        </Link>
      </div>

      <div className={`ticket-body${claimed && pressed !== 'void' ? ' is-claimed' : ''}`}>
        {(claimed || pressed === 'void') && (
          <Stamp kind={pressed === 'void' ? 'void' : 'claimed'} animate={pressed !== null} />
        )}

        <div className="ticket-head">
          <span className={`cat-badge cat-${current.type}`}><CategoryIcon category={current.category} size={22} /></span>
          <div>
            <h1 id="ticket-title" ref={headingRef} tabIndex={-1}>{current.item_name}</h1>
            <p className="ticket-cat">{current.category}</p>
          </div>
        </div>

        <p className="ticket-desc">{current.description}</p>

        <dl className="fields">
          <div className="field-wide"><dt>{lost ? 'Last seen at' : 'Found at'}</dt><dd>{current.location}</dd></div>
          <div className="field-l"><dt>{lost ? 'Date lost' : 'Date found'}</dt><dd className="num">{formatDate(current.date)}</dd></div>
          <div><dt>Logged</dt><dd className="num">{formatTimestamp(current.created_at)}</dd></div>
          <div className="field-wide">
            <dt>Contact</dt>
            <dd><a href={`mailto:${current.contact_email}?subject=${subject}`}>{current.contact_email}</a></dd>
          </div>
        </dl>

        {actionError && <p className="error-text" role="alert">{actionError}</p>}

        {confirming ? (
          <div className="confirm" role="alertdialog" aria-labelledby="confirm-q" aria-describedby="confirm-d">
            <p id="confirm-q" className="confirm-q">Delete {ticketNo(current.id)}?</p>
            <p id="confirm-d" className="confirm-d">The record is removed from the database. This can’t be undone.</p>
            <div className="btn-row">
              <button type="button" className="btn btn-danger" onClick={remove} disabled={busy} autoFocus>
                <Trash2 size={16} aria-hidden="true" /> Delete
              </button>
              <button type="button" className="btn" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="ticket-actions">
            {!claimed && (
              <button type="button" className="btn btn-primary" onClick={claim} disabled={busy}>
                <CircleCheck size={17} aria-hidden="true" /> Mark as claimed
              </button>
            )}
            <a className="btn" href={`mailto:${current.contact_email}?subject=${subject}`}>
              <Mail size={16} aria-hidden="true" /> Email
            </a>
            <Link className="btn" to={`/reports/${current.id}/edit`}>
              <Pencil size={16} aria-hidden="true" /> Edit
            </Link>
            <button type="button" className="btn btn-quiet-danger" onClick={() => setConfirming(true)} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> Delete
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
