import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import EmptyArt from '../components/EmptyArt'

export default function NotFound({ what = 'page' }: { what?: 'page' | 'ticket' }) {
  useEffect(() => {
    document.title = 'Not found · Campus Lost & Found'
  }, [])
  return (
    <div className="notfound">
      <EmptyArt kind="missing" />
      <h1>{what === 'ticket' ? 'No ticket on file' : 'Page not found'}</h1>
      <p>{what === 'ticket'
        ? 'That record doesn’t exist. It may have been deleted, or the number is wrong.'
        : 'There’s nothing at this address.'}</p>
      <Link className="btn btn-primary" to="/records">Back to records</Link>
    </div>
  )
}
