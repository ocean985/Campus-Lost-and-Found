import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/reports'
import ReportForm from '../components/ReportForm'

export default function NewReport() {
  const navigate = useNavigate()
  useEffect(() => {
    document.title = 'Post a report · Campus Lost & Found'
  }, [])

  return (
    <div className="container form-page">
      <Link to="/" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> All reports</Link>
      <h1>Post a report</h1>
      <p className="muted lede">Takes about a minute. Everyone on campus can see it right away.</p>
      <ReportForm
        submitLabel="Post report"
        onSubmit={async (input) => {
          const created = await api.create(input)
          navigate(`/reports/${created.id}`, { state: { toast: 'Your report is posted.' } })
        }}
      />
    </div>
  )
}
