import { Plus, Search, SearchX, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/reports'
import CategoryIcon from '../components/CategoryIcon'
import ReportCard from '../components/ReportCard'
import { CATEGORIES, type Report } from '../types'

const TABS = [
  { value: '', label: 'All' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
]

export default function ReportList() {
  // Filters live in the URL (?q=&type=&category=) so a search can be shared or bookmarked.
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const type = params.get('type') ?? ''

  const [search, setSearch] = useState(q)
  const [reports, setReports] = useState<Report[] | null>(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    document.title = 'Campus Lost & Found'
  }, [])

  // Wait until typing pauses before searching, so we don't send a request per keystroke.
  useEffect(() => {
    const t = setTimeout(() => updateParam('q', search.trim()), 300)
    return () => clearTimeout(t)
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false
    setError('')
    api
      .list({ q, category, type })
      .then((data) => !cancelled && setReports(data))
      .catch((err: Error) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [q, category, type, reload])

  function updateParam(key: string, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  function clearAll() {
    setSearch('')
    setParams({}, { replace: true })
  }

  const filtered = Boolean(q || category || type)

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Lost it? Found it?<br />Post it here.</h1>
          <p>Search everything reported around campus, or post a report so it finds its way home.</p>
          <form className="hero-search" role="search" onSubmit={(e) => { e.preventDefault(); updateParam('q', search.trim()) }}>
            <Search size={20} aria-hidden="true" />
            <label htmlFor="search" className="sr-only">Search reports</label>
            <input id="search" type="search" value={search} autoComplete="off"
              placeholder="Search items or places"
              onChange={(e) => setSearch(e.target.value)} />
          </form>
        </div>
      </section>

      <div className="container">
        <div className="toolbar">
          <div className="tabs" role="group" aria-label="Show">
            {TABS.map((t) => (
              <button key={t.value} type="button" className="tab" aria-pressed={type === t.value}
                onClick={() => updateParam('type', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="select-wrap">
            <label htmlFor="filter-category" className="sr-only">Category</label>
            <select id="filter-category" value={category} onChange={(e) => updateParam('category', e.target.value)}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="chips" role="group" aria-label="Quick category filter">
          {CATEGORIES.slice(0, 8).map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c}
              onClick={() => updateParam('category', category === c ? '' : c)}>
              <CategoryIcon category={c} size={16} /> {c}
            </button>
          ))}
        </div>

        <div aria-live="polite" aria-busy={reports === null}>
          {error ? (
            <div className="state">
              <TriangleAlert size={36} aria-hidden="true" />
              <h2>Couldn’t load reports</h2>
              <p>{error}</p>
              <button className="button" onClick={() => setReload((n) => n + 1)}>Try again</button>
            </div>
          ) : reports === null ? (
            <ul className="card-grid" aria-label="Loading reports">
              {Array.from({ length: 6 }, (_, i) => <li key={i} className="card skeleton" />)}
            </ul>
          ) : reports.length === 0 ? (
            <div className="state">
              <SearchX size={36} aria-hidden="true" />
              {filtered ? (
                <>
                  <h2>Nothing matches that</h2>
                  <p>Try a different word, or clear the filters to see everything.</p>
                  <button className="button" onClick={clearAll}>Clear filters</button>
                </>
              ) : (
                <>
                  <h2>No reports yet</h2>
                  <p>When someone posts a lost or found item, it’ll show up here.</p>
                  <Link className="button button-primary" to="/reports/new"><Plus size={18} aria-hidden="true" /> Post the first one</Link>
                </>
              )}
            </div>
          ) : (
            <>
              <p className="result-count">
                {reports.length} {reports.length === 1 ? 'report' : 'reports'}
                {filtered && <> · <button className="link-button" onClick={clearAll}>Clear filters</button></>}
              </p>
              <ul className="card-grid">
                {reports.map((r) => <ReportCard key={r.id} report={r} />)}
              </ul>
            </>
          )}
        </div>
      </div>
    </>
  )
}
