import { ArrowRight, Rotate3d } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { openByBuilding } from '../campus'
import type { Report } from '../types'

const Campus3D = lazy(() => import('./Campus3D'))

// Landing-page map section: the 3D campus (loaded lazily) plus a list of buildings
// with open tickets, each linking to Records filtered to that building.
export default function CampusMap({ reports }: { reports: Report[] | null }) {
  const { list, elsewhere } = openByBuilding(reports ?? [])

  return (
    <figure className="map3d" aria-labelledby="map-cap">
      <div className="map3d-stage">
        {reports && (
          <Suspense fallback={null}>
            <Campus3D counts={list} mode="map" />
          </Suspense>
        )}
        <p className="map3d-hint" aria-hidden="true"><Rotate3d size={16} /> Drag to turn the campus</p>
        <p className="map3d-credit">
          Buildings © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors
        </p>
      </div>
      <figcaption id="map-cap" className="map3d-side">
        <span className="map3d-legend">
          <span><i className="dot-found" /> Found, waiting for owner</span>
          <span><i className="dot-lost" /> Lost, still missing</span>
        </span>
        <ol className="hotspots">
          {list.map(({ building, found, lost }) => (
            <li key={building.name}>
              <Link to={`/records?q=${encodeURIComponent(building.match[0])}`}>
                <span className="hs-name">{building.name}</span>
                <span className="hs-counts">
                  {found > 0 && <span className="n-found">{found}<span className="sr-only"> found</span></span>}
                  {lost > 0 && <span className="n-lost">{lost}<span className="sr-only"> lost</span></span>}
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
        {reports && list.length === 0 && <p className="hs-empty">No open items on the map right now.</p>}
        {elsewhere > 0 && <p className="hs-more">+{elsewhere} more elsewhere on campus</p>}
      </figcaption>
    </figure>
  )
}
