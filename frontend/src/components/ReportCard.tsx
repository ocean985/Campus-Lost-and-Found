import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Report } from '../types'
import { formatDate, relativeDay } from '../format'
import { ClaimedBadge, TypeBadge } from './Badges'
import CategoryIcon from './CategoryIcon'

export default function ReportCard({ report }: { report: Report }) {
  const claimed = report.status === 'claimed'
  return (
    <li className={`card card-${report.type}${claimed ? ' is-claimed' : ''}`}>
      <div className="card-top">
        <span className="card-icon"><CategoryIcon category={report.category} /></span>
        <div className="card-pills">
          <TypeBadge type={report.type} />
          {claimed && <ClaimedBadge />}
        </div>
      </div>
      <h2 className="card-title">
        <Link to={`/reports/${report.id}`}>{report.item_name}</Link>
      </h2>
      <p className="card-desc">{report.description}</p>
      <div className="card-meta">
        <span><MapPin size={15} aria-hidden="true" /> {report.location}</span>
        <span title={formatDate(report.date)}>
          <CalendarDays size={15} aria-hidden="true" /> {relativeDay(report.date)}
        </span>
      </div>
    </li>
  )
}
