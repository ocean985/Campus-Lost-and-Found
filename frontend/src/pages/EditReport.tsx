import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/reports'
import ReportForm from '../components/ReportForm'
import type { Report } from '../types'
import NotFound from './NotFound'

export default function EditReport() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const [report, setReport] = useState<Report | null>(null)
  const [error, setError] = useState<ApiError | null>(null)

  useEffect(() => {
    document.title = 'Edit report · Campus Lost & Found'
    if (!Number.isInteger(id)) return
    api.get(id).then(setReport).catch((err: ApiError) => setError(err))
  }, [id])

  if (!Number.isInteger(id) || error?.status === 404) return <NotFound what="report" />
  if (error) return <div className="container"><div className="alert alert-error" role="alert">{error.message}</div></div>
  if (!report) return <div className="container form-page"><p className="muted">Loading…</p></div>

  const { type, item_name, category, description, location, date, contact_email } = report

  return (
    <div className="container form-page">
      <Link to={`/reports/${id}`} className="back-link"><ArrowLeft size={16} aria-hidden="true" /> Back to report</Link>
      <h1>Edit report</h1>
      <ReportForm
        initial={{ type, item_name, category, description, location, date: date.slice(0, 10), contact_email }}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await api.update(id, input)
          navigate(`/reports/${id}`, { state: { toast: 'Changes saved.' } })
        }}
      />
    </div>
  )
}
