import { SearchX } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function NotFound({ what = 'page' }: { what?: string }) {
  useEffect(() => {
    document.title = 'Not found · Campus Lost & Found'
  }, [])
  return (
    <div className="container">
      <div className="state state-page">
        <SearchX size={44} aria-hidden="true" />
        <h1>This {what} is lost too</h1>
        <p>It may have been deleted, or the link is wrong.</p>
        <Link className="button button-primary" to="/">Back to all reports</Link>
      </div>
    </div>
  )
}
