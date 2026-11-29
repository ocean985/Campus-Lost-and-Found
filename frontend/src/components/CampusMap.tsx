import { Link } from 'react-router-dom'
import type { Report } from '../types'

// A schematic of campus buildings (not to scale, not real positions).
// Each report is matched to a building by name in its location text.
export const BUILDINGS: { name: string; short: string; match: string[]; x: number; y: number; w: number; h: number }[] = [
  { name: 'Pickler Memorial Library', short: 'Pickler Library', match: ['pickler', 'library'], x: 40, y: 30, w: 150, h: 70 },
  { name: 'Student Union Building', short: 'Student Union', match: ['student union', 'sub'], x: 220, y: 30, w: 130, h: 70 },
  { name: 'Magruder Hall', short: 'Magruder Hall', match: ['magruder'], x: 380, y: 30, w: 120, h: 70 },
  { name: 'Violette Hall', short: 'Violette Hall', match: ['violette'], x: 40, y: 140, w: 130, h: 64 },
  { name: 'Ophelia Parrish', short: 'Ophelia Parrish', match: ['ophelia', 'parrish'], x: 200, y: 140, w: 150, h: 64 },
  { name: 'Baldwin Hall', short: 'Baldwin Hall', match: ['baldwin'], x: 380, y: 140, w: 120, h: 64 },
  { name: 'McClain Hall', short: 'McClain Hall', match: ['mcclain'], x: 40, y: 244, w: 120, h: 56 },
  { name: 'Kirk Building', short: 'Kirk Building', match: ['kirk'], x: 190, y: 244, w: 110, h: 56 },
  { name: 'Recreation Center', short: 'Rec Center', match: ['rec center', 'recreation'], x: 330, y: 244, w: 170, h: 56 },
]

export function buildingFor(location: string) {
  const l = location.toLowerCase()
  return BUILDINGS.find((b) => b.match.some((m) => new RegExp(`\\b${m}\\b`).test(l)))
}

export default function CampusMap({ reports }: { reports: Report[] }) {
  const counts = new Map<string, { lost: number; found: number }>()
  let elsewhere = 0
  for (const r of reports) {
    if (r.status !== 'open') continue
    const b = buildingFor(r.location)
    if (!b) { elsewhere++; continue }
    const c = counts.get(b.name) ?? { lost: 0, found: 0 }
    c[r.type]++
    counts.set(b.name, c)
  }

  return (
    <figure className="map">
      <svg viewBox="0 0 540 330" role="img" aria-labelledby="map-title map-desc">
        <title id="map-title">Where open items were lost or found</title>
        <desc id="map-desc">
          {BUILDINGS.map((b) => {
            const c = counts.get(b.name)
            return c ? `${b.name}: ${c.found} found, ${c.lost} lost. ` : ''
          }).join('') || 'No open items.'}
        </desc>
        {/* paths between buildings */}
        <path d="M20 120H520M20 224H520M195 20V310M365 20V310" className="map-path" />
        {BUILDINGS.map((b) => {
          const c = counts.get(b.name)
          const total = c ? c.lost + c.found : 0
          return (
            <g key={b.name} className={`map-bldg${total ? ' has-items' : ''}`}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" />
              <text x={b.x + 10} y={b.y + 20} className="map-label">{b.short}</text>
              {c && (
                <g transform={`translate(${b.x + b.w - 14} ${b.y + b.h - 16})`}>
                  {c.found > 0 && <><circle r="11" cx={c.lost ? -26 : 0} className="pin-found" /><text x={c.lost ? -26 : 0} y="4" className="pin-num">{c.found}</text></>}
                  {c.lost > 0 && <><circle r="11" className="pin-lost" /><text y="4" className="pin-num">{c.lost}</text></>}
                </g>
              )}
            </g>
          )
        })}
      </svg>
      <figcaption>
        <span className="legend"><i className="dot-found" /> Found, waiting for owner</span>
        <span className="legend"><i className="dot-lost" /> Lost, still missing</span>
        {elsewhere > 0 && <span className="legend">+{elsewhere} elsewhere</span>}
        <span className="map-note">Schematic, not to scale. <Link to="/records">Open the records</Link></span>
      </figcaption>
    </figure>
  )
}
