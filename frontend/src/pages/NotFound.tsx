import { SearchX } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function NotFound({ what = 'page' }: { what?: 'page' | 'ticket' }) {
  useEffect(() => {
    document.title = 'Not found · Campus Lost & Found'
  }, [])
  return (
    <div className="notfound">
      <SearchX size={36} aria-hidden="true" />
      <h1>{what === 'ticket' ? 'No ticket on file' : 'Page not found'}</h1>
      <p>{what === 'ticket'
        ? 'That record doesn’t exist. It may have been deleted, or the number is wrong.'
        : 'There’s nothing at this address.'}</p>
      <Link className="btn btn-primary" to="/">Back to records</Link>
    </div>
  )
}
