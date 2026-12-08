import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/reports'
import ReportForm from '../components/ReportForm'
import { ticketNo } from '../format'
import type { Report } from '../types'
import NotFound from './NotFound'

// /reports/:id/edit — loads the ticket, shows it in ReportForm, and saves with PUT /api/reports/<id>.
// Unknown ids show the not-found page.
export default function EditReport() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState<ApiError | null>(null)

  useEffect(() => {
    document.title = 'Edit ticket · Campus Lost & Found'
    if (!Number.isInteger(id)) return
    api.get(id).then(setReport).catch((err: ApiError) => setError(err))
  }, [id])

  if (!Number.isInteger(id) || error?.status === 404) return <NotFound what="ticket" />
  if (error) return <div className="form-page"><div className="alert" role="alert">{error.message}</div></div>
  if (!report) return <div className="form-page"><div className="skel skel-title" /><div className="skel skel-block" /></div>

  const { type, item_name, category, description, location, date, contact_email } = report

  return (
    <div className="form-page">
      <Link to={`/reports/${id}`} className="back"><ArrowLeft size={16} aria-hidden="true" /> {ticketNo(id)}</Link>
      <h1>Edit <span className="num carbon">{ticketNo(id)}</span></h1>
      <p className="lede">Changes are saved to the record when you press Save.</p>
      <ReportForm
        initial={{ type, item_name, category, description, location, date: date.slice(0, 10), contact_email }}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await api.update(id, input)
          navigate(`/reports/${id}`, { state: { toast: `${ticketNo(id)} updated.` } })
        }}
      />
    </div>
  )
}
