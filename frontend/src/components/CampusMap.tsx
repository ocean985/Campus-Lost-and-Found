import { Link } from 'react-router-dom'
import type { Report } from '../types'

// Simplified from Truman State's official campus map
// (https://www.truman.edu/admission-cost/visit-truman/campus-map-directions/campus-map/).
// Coordinates follow that map's layout; footprints are simplified to rectangles.
// Each report is placed on a building by matching its location text.
type Building = { name: string; short: string; match: string[]; x: number; y: number; w: number; h: number; lx: number; ly: number }

export const BUILDINGS: Building[] = [
  { name: 'West Campus Suites', short: 'West Campus Suites', match: ['west campus'], x: 195, y: 125, w: 110, h: 125, lx: 250, ly: 105 },
  { name: 'McClain Hall', short: 'McClain', match: ['mcclain'], x: 553, y: 180, w: 72, h: 118, lx: 589, ly: 165 },
  { name: 'Baldwin Hall', short: 'Baldwin', match: ['baldwin'], x: 640, y: 185, w: 86, h: 95, lx: 683, ly: 170 },
  { name: 'Ophelia Parrish', short: 'Ophelia Parrish', match: ['ophelia', 'parrish'], x: 845, y: 182, w: 190, h: 68, lx: 940, ly: 167 },
  { name: 'Recreation Center', short: 'REC Center', match: ['rec center', 'recreation'], x: 358, y: 245, w: 122, h: 122, lx: 419, ly: 230 },
  { name: 'Pickler Memorial Library', short: 'Pickler Library', match: ['pickler', 'library'], x: 650, y: 325, w: 80, h: 168, lx: 690, ly: 312 },
  { name: 'Missouri Hall', short: 'Missouri', match: ['missouri'], x: 935, y: 265, w: 95, h: 125, lx: 1092, ly: 333 },
  { name: 'Kirk Memorial', short: 'Kirk Memorial', match: ['kirk memorial'], x: 768, y: 425, w: 44, h: 40, lx: 790, ly: 410 },
  { name: 'Kirk Building', short: 'Kirk Bldg', match: ['kirk building', 'kirk bldg'], x: 868, y: 398, w: 52, h: 82, lx: 894, ly: 383 },
  { name: 'Centennial Hall', short: 'Centennial', match: ['centennial'], x: 370, y: 398, w: 88, h: 155, lx: 414, ly: 383 },
  { name: 'Student Union Building', short: 'Student Union', match: ['student union', 'sub'], x: 535, y: 430, w: 76, h: 125, lx: 573, ly: 415 },
  { name: 'BNB Hall', short: 'BNB', match: ['bnb'], x: 940, y: 430, w: 85, h: 150, lx: 982, ly: 415 },
  { name: 'Magruder Hall', short: 'Magruder', match: ['magruder'], x: 655, y: 528, w: 70, h: 172, lx: 690, ly: 516 },
  { name: 'Violette Hall', short: 'Violette', match: ['violette'], x: 808, y: 605, w: 92, h: 115, lx: 854, ly: 590 },
  { name: 'Dobson Hall', short: 'Dobson', match: ['dobson'], x: 940, y: 612, w: 75, h: 105, lx: 977, ly: 597 },
  { name: 'General Services Building', short: 'General Services', match: ['general services', 'gsb'], x: 555, y: 828, w: 90, h: 76, lx: 600, ly: 813 },
  { name: 'Ryle Hall', short: 'Ryle', match: ['ryle'], x: 937, y: 772, w: 85, h: 155, lx: 979, ly: 757 },
  { name: 'Pershing Building', short: 'Pershing', match: ['pershing'], x: 595, y: 920, w: 120, h: 130, lx: 655, ly: 1075 },
  { name: 'Health Sciences Building', short: 'Health Sciences', match: ['health sciences'], x: 742, y: 985, w: 70, h: 36, lx: 820, ly: 1050 },
  { name: 'Stokes Stadium', short: 'Stokes Stadium', match: ['stokes', 'stadium'], x: 780, y: 1112, w: 215, h: 120, lx: 887, ly: 1256 },
  { name: 'Barnett Hall', short: 'Barnett', match: ['barnett'], x: 330, y: 1178, w: 90, h: 128, lx: 375, ly: 1163 },
]

function hasWord(text: string, needle: string) {
  return new RegExp(`(^|[^a-z])${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(text)
}

export function buildingFor(location: string) {
  const l = location.toLowerCase()
  return BUILDINGS.find((b) => b.match.some((m) => hasWord(l, m)))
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
  const summary = BUILDINGS.map((b) => {
    const c = counts.get(b.name)
    return c ? `${b.name}: ${c.found} found, ${c.lost} lost.` : ''
  }).filter(Boolean).join(' ')

  return (
    <figure className="map">
      <svg viewBox="20 20 1235 1310" role="img" aria-labelledby="map-title map-desc">
        <title id="map-title">Campus map of open lost and found items</title>
        <desc id="map-desc">{summary || 'No open items on the map.'}</desc>

        {/* streets */}
        <g className="map-streets">
          <path d="M20 118H1255M20 742H1255M20 578H505M740 1322H1040" />
          <path d="M115 20V1330M505 20V742L640 1330M1040 742V1330M1160 100V742" />
        </g>
        <g className="map-street-names">
          <text x="760" y="110">NORMAL</text>
          <text x="250" y="734">PATTERSON</text>
          <text x="250" y="570">RANDOLPH</text>
          <text x="497" y="260" transform="rotate(-90 497 260)">FRANKLIN</text>
          <text x="107" y="460" transform="rotate(-90 107 460)">FIRST</text>
          <text x="1032" y="1000" transform="rotate(-90 1032 1000)">FLORENCE</text>
          <text x="1152" y="300" transform="rotate(-90 1152 300)">DAVIS</text>
        </g>

        {BUILDINGS.map((b) => {
          const c = counts.get(b.name)
          const total = c ? c.lost + c.found : 0
          const cx = b.x + b.w / 2
          const cy = b.y + b.h / 2
          return (
            <g key={b.name} className={`map-bldg${total ? ' has-items' : ''}`}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="4" />
              <text x={b.lx} y={b.ly} className="map-label">{b.short}</text>
              {c && (
                <g transform={`translate(${cx} ${cy})`} className="map-pins">
                  {c.found > 0 && <g transform={`translate(${c.lost ? -17 : 0} 0)`}><circle r="17" className="pin-found" /><text y="7" className="pin-num">{c.found}</text></g>}
                  {c.lost > 0 && <g transform={`translate(${c.found ? 17 : 0} 0)`}><circle r="17" className="pin-lost" /><text y="7" className="pin-num">{c.lost}</text></g>}
                </g>
              )}
            </g>
          )
        })}
        {/* compass */}
        <g className="map-compass" transform="translate(240 850)">
          <path d="M0 -34 9 0 0 34 -9 0Z" />
          <text y="-44">N</text>
        </g>
      </svg>
      <figcaption>
        <span className="legend"><i className="dot-found" /> Found, waiting for owner</span>
        <span className="legend"><i className="dot-lost" /> Lost, still missing</span>
        {elsewhere > 0 && <span className="legend">+{elsewhere} elsewhere on campus</span>}
        <span className="map-note">
          Simplified from <a href="https://www.truman.edu/admission-cost/visit-truman/campus-map-directions/campus-map/" target="_blank" rel="noreferrer">Truman’s campus map</a> · <Link to="/records">Open the records</Link>
        </span>
      </figcaption>
    </figure>
  )
}
