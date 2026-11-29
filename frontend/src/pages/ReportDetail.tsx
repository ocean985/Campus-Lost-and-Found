import { ArrowLeft, CalendarDays, CircleCheck, Clock, Mail, MapPin, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/reports'
import { ClaimedBadge, TypeBadge } from '../components/Badges'
import CategoryIcon from '../components/CategoryIcon'
import { formatDate, formatTimestamp } from '../format'
import type { Report } from '../types'
import NotFound from './NotFound'

export default function ReportDetail() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  useEffect(() => {
    if (!Number.isInteger(id)) return
    api.get(id).then(setReport).catch((err: ApiError) => setError(err))
  }, [id])

  useEffect(() => {
    if (report) document.title = `${report.item_name} (${report.type}) · Campus Lost & Found`
  }, [report])

  if (!Number.isInteger(id) || error?.status === 404) return <NotFound what="report" />
  if (error) return <div className="container"><div className="alert alert-error" role="alert">{error.message}</div></div>
  if (!report) return <div className="container detail"><p className="muted">Loading…</p></div>

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setActionError('')
    try {
      await action()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  const claim = () => run(async () => setReport(await api.claim(id)))
  const remove = () =>
    run(async () => {
      await api.remove(id)
      navigate('/', { replace: true, state: { toast: `“${report.item_name}” was deleted.` } })
    })

  const claimed = report.status === 'claimed'
  const lost = report.type === 'lost'
  const subject = encodeURIComponent(`About your ${lost ? 'lost' : 'found'} item: ${report.item_name}`)

  return (
    <div className="container detail">
      <Link to="/" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> All reports</Link>

      <div className="detail-grid">
        <article className={`detail-main detail-${report.type}`}>
          <div className="detail-head">
            <span className="card-icon card-icon-lg"><CategoryIcon category={report.category} size={28} /></span>
            <div>
              <div className="card-pills">
                <TypeBadge type={report.type} />
                {claimed && <ClaimedBadge />}
                <span className="muted small">{report.category}</span>
              </div>
              <h1>{report.item_name}</h1>
            </div>
          </div>

          <p className="detail-desc">{report.description}</p>

          <dl className="facts">
            <div>
              <dt><MapPin size={16} aria-hidden="true" /> {lost ? 'Last seen' : 'Found at'}</dt>
              <dd>{report.location}</dd>
            </div>
            <div>
              <dt><CalendarDays size={16} aria-hidden="true" /> {lost ? 'Lost on' : 'Found on'}</dt>
              <dd>{formatDate(report.date)}</dd>
            </div>
            <div>
              <dt><Clock size={16} aria-hidden="true" /> Reported</dt>
              <dd>{formatTimestamp(report.created_at)}</dd>
            </div>
          </dl>
        </article>

        <aside className="panel">
          {claimed ? (
            <div className="panel-claimed">
              <CircleCheck size={28} aria-hidden="true" />
              <h2>Back with its owner</h2>
              <p>This item has been marked as claimed.</p>
            </div>
          ) : (
            <>
              <h2>{lost ? 'Have you seen it?' : 'Is this yours?'}</h2>
              <p className="muted">Email the person who posted this report.</p>
              <a className="button button-primary button-block" href={`mailto:${report.contact_email}?subject=${subject}`}>
                <Mail size={18} aria-hidden="true" /> Email {report.contact_email}
              </a>
              <button className="button button-block" onClick={claim} disabled={busy}>
                <CircleCheck size={18} aria-hidden="true" /> Mark as claimed
              </button>
            </>
          )}

          {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}

          <div className="panel-footer">
            <Link className="button button-ghost" to={`/reports/${id}/edit`}>
              <Pencil size={16} aria-hidden="true" /> Edit
            </Link>
            {!confirmingDelete && (
              <button className="button button-ghost danger" onClick={() => setConfirmingDelete(true)}>
                <Trash2 size={16} aria-hidden="true" /> Delete
              </button>
            )}
          </div>
          {confirmingDelete && (
            <div className="confirm" role="alertdialog" aria-labelledby="confirm-title">
              <p id="confirm-title"><strong>Delete this report?</strong> This can’t be undone.</p>
              <div className="confirm-actions">
                <button className="button button-danger" onClick={remove} disabled={busy} autoFocus>Delete</button>
                <button className="button" onClick={() => setConfirmingDelete(false)} disabled={busy}>Cancel</button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
