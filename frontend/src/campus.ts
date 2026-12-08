import type { Report } from './types'

// Campus buildings the desk sees reports from. `osm` is the building's name in
// OpenStreetMap (src/data/campus.json), `match` the words a report's location
// text is matched against.
export type Building = { name: string; short: string; osm: string; match: string[] }

export const BUILDINGS: Building[] = [
  { name: 'West Campus Suites', short: 'West Campus', osm: 'West Campus Suites', match: ['west campus'] },
  { name: 'McClain Hall', short: 'McClain', osm: 'McClain Hall', match: ['mcclain'] },
  { name: 'Baldwin Hall', short: 'Baldwin', osm: 'Baldwin Hall', match: ['baldwin'] },
  { name: 'Ophelia Parrish', short: 'Ophelia Parrish', osm: 'Ophelia Parrish', match: ['ophelia', 'parrish'] },
  { name: 'Recreation Center', short: 'Rec Center', osm: 'Recreation Center', match: ['rec center', 'recreation'] },
  { name: 'Pickler Memorial Library', short: 'Pickler Library', osm: 'Pickler Memorial Library', match: ['pickler', 'library'] },
  { name: 'Missouri Hall', short: 'Missouri', osm: 'Missouri Hall', match: ['missouri'] },
  { name: 'Kirk Memorial', short: 'Kirk Memorial', osm: 'Kirk Memorial', match: ['kirk memorial'] },
  { name: 'Kirk Building', short: 'Kirk Bldg', osm: 'Kirk Building', match: ['kirk building', 'kirk bldg'] },
  { name: 'Centennial Hall', short: 'Centennial', osm: 'Centennial Hall', match: ['centennial'] },
  { name: 'Student Union Building', short: 'Student Union', osm: 'Student Union Building', match: ['student union', 'sub'] },
  { name: 'BNB Hall', short: 'BNB', osm: 'BNB Hall', match: ['bnb', 'blanton', 'nason', 'brewer'] },
  { name: 'Magruder Hall', short: 'Magruder', osm: 'Magruder Hall', match: ['magruder'] },
  { name: 'Violette Hall', short: 'Violette', osm: 'Violette Hall', match: ['violette'] },
  { name: 'Dobson Hall', short: 'Dobson', osm: 'Dobson Hall', match: ['dobson'] },
  { name: 'General Services Building', short: 'General Services', osm: 'General Services Building', match: ['general services', 'gsb'] },
  { name: 'Ryle Hall', short: 'Ryle', osm: 'Ryle Hall', match: ['ryle'] },
  { name: 'Pershing Building', short: 'Pershing', osm: 'Pershing Building', match: ['pershing'] },
  { name: 'Health Sciences Building', short: 'Health Sciences', osm: 'Health Sciences Building', match: ['health sciences'] },
  { name: 'Stokes Stadium', short: 'Stokes Stadium', osm: 'Stokes Stadium', match: ['stokes', 'stadium'] },
  { name: 'Barnett Hall', short: 'Barnett', osm: 'Barnett Hall', match: ['barnett'] },
  { name: 'Grim Hall', short: 'Grim', osm: 'Ezra C. Grim Hall', match: ['grim'] },
  { name: 'McKinney Center', short: 'McKinney', osm: 'McKinney Center', match: ['mckinney'] },
]

// True if `needle` appears in `text` as a whole word ("ryle" matches "Ryle Hall" but not "Coryle").
function hasWord(text: string, needle: string) {
  return new RegExp(`(^|[^a-z])${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(text)
}

// Finds which campus building a free-text location mentions, if any (used for the map pins).
export function buildingFor(location: string) {
  const l = location.toLowerCase()
  return BUILDINGS.find((b) => b.match.some((m) => hasWord(l, m)))
}

export type BuildingCount = { building: Building; lost: number; found: number }

/** Open reports per building, busiest first, plus how many matched no building. */
export function openByBuilding(reports: Report[]) {
  const counts = new Map<string, BuildingCount>()
  let elsewhere = 0
  for (const r of reports) {
    if (r.status !== 'open') continue
    const b = buildingFor(r.location)
    if (!b) { elsewhere++; continue }
    const c = counts.get(b.name) ?? { building: b, lost: 0, found: 0 }
    c[r.type]++
    counts.set(b.name, c)
  }
  const list = [...counts.values()].sort((a, b) => b.lost + b.found - (a.lost + a.found) || a.building.short.localeCompare(b.building.short))
  return { list, elsewhere }
}
