import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/reports'
import ReportForm from '../components/ReportForm'
import { ticketNo } from '../format'

// /reports/new — empty ReportForm; creates the ticket with POST /api/reports, then opens it.
export default function NewReport() {
  const navigate = useNavigate()
  useEffect(() => {
    document.title = 'Log item · Campus Lost & Found'
  }, [])

  return (
    <div className="form-page">
      <Link to="/records" className="back"><ArrowLeft size={16} aria-hidden="true" /> Records</Link>
      <h1>Log an item</h1>
      <p className="lede">Creates a new ticket in the records. Every field is required.</p>
      <ReportForm
        submitLabel="Create ticket"
        onSubmit={async (input) => {
          const created = await api.create(input)
          navigate(`/reports/${created.id}`, { state: { toast: `Ticket ${ticketNo(created.id)} created.` } })
        }}
      />
    </div>
  )
}
