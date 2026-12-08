import { ArrowDown, ArrowUp, ChevronsUpDown, Plus, Search, TriangleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../api/reports'
import CategoryIcon from '../components/CategoryIcon'
import { StatusChip, TypeChip } from '../components/Chips'
import TicketPanel from '../components/TicketPanel'
import EmptyArt from '../components/EmptyArt'
import { useCountUp } from '../hooks/motion'
import { formatDate, ticketNo } from '../format'
import { CATEGORIES, type Report } from '../types'
import NotFound from './NotFound'

type SortKey = 'id' | 'item_name' | 'location' | 'type' | 'date' | 'status'
type SortDir = 'asc' | 'desc'

const TYPE_TABS = [
  { value: '', label: 'All' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
]

type ViewKey = 'total' | 'found' | 'lost' | 'claimed'
// The desk totals double as filters: each one sets the type/status it counts.
const VIEWS: { key: ViewKey; label: string; type: string; status: string }[] = [
  { key: 'total', label: 'On file', type: '', status: '' },
  { key: 'found', label: 'Waiting for owner', type: 'found', status: 'open' },
  { key: 'lost', label: 'Still missing', type: 'lost', status: 'open' },
  { key: 'claimed', label: 'Returned', type: '', status: 'claimed' },
]

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: 'id', label: 'Ticket', className: 'col-ticket' },
  { key: 'item_name', label: 'Item', className: 'col-item' },
  { key: 'location', label: 'Where', className: 'col-where' },
  { key: 'type', label: 'Type', className: 'col-type' },
  { key: 'date', label: 'Date', className: 'col-date' },
  { key: 'status', label: 'Status', className: 'col-status' },
]

// One desk-total tab (On file, Waiting for owner, Still missing, Returned) that doubles as a filter.
function ViewTab({ label, count, pressed, onClick }: { label: string; count: number | null; pressed: boolean; onClick: () => void }) {
  const shown = useCountUp(count, 600)
  return (
    <button type="button" className="view-tab" aria-pressed={pressed} onClick={onClick}>
      <span>{label}</span> <span className="view-count">{shown ?? '–'}</span>
    </button>
  )
}

// Records page: the searchable, sortable table of every ticket, the desk-total tabs,
// and the ticket panel for /reports/:id. Re-fetches from the API whenever the filters change.
export default function Records() {
  const params = useParams()
  const selectedId = params.id !== undefined ? Number(params.id) : null
  const navigate = useNavigate()

  // Search and filters live in the URL so the backend request is visible and shareable:
  // ?q=&type=&category= go to the API; status and sort are applied here in the browser.
  const [search, setSearch] = useSearchParams()
  const q = search.get('q') ?? ''
  const type = search.get('type') ?? ''
  const category = search.get('category') ?? ''
  const status = search.get('status') ?? ''
  const sort = (search.get('sort') as SortKey) || 'id'
  const dir = (search.get('dir') as SortDir) || 'desc'
  const qs = search.toString()
  const listPath = `/records${qs ? `?${qs}` : ''}`

  const [query, setQuery] = useState(q)
  const [rows, setRows] = useState<Report[] | null>(null)
  const [all, setAll] = useState<Report[] | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [missing, setMissing] = useState(false)
  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (selectedId === null) document.title = 'Records · Campus Lost & Found'
    setMissing(false)
  }, [selectedId])

  // Wait for typing to pause before searching. Uses the latest setter so a sort or
  // filter clicked during the pause isn't overwritten, and skips when nothing changed.
  const setSearchRef = useRef(setSearch)
  setSearchRef.current = setSearch
  const qRef = useRef(q)
  qRef.current = q
  useEffect(() => {
    const t = setTimeout(() => {
      const value = query.trim()
      if (value === qRef.current) return
      setSearchRef.current(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (value) next.set('q', value)
          else next.delete('q')
          return next
        },
        { replace: true },
      )
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  // Filtered list (what the table shows) and the whole table (desk totals).
  useEffect(() => {
    let cancelled = false
    setError('')
    api
      .list({ q, type, category })
      .then((data) => !cancelled && setRows(data))
      .catch((err: Error) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [q, type, category, version])

  useEffect(() => {
    let cancelled = false
    api.list().then((data) => !cancelled && setAll(data)).catch(() => {})
    return () => {
      cancelled = true
    }
  }, [version])

  // Sets or removes one filter in the URL (q, type, category, status); empty means removed.
  function setParam(key: string, value: string) {
    setSearch(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  // Column header click: sorts by that column, or flips the direction if it's already sorted by it.
  function toggleSort(key: SortKey) {
    setSearch(
      (prev) => {
        const next = new URLSearchParams(prev)
        const same = (prev.get('sort') || 'id') === key
        const nextDir = same ? (dir === 'asc' ? 'desc' : 'asc') : key === 'id' || key === 'date' ? 'desc' : 'asc'
        if (key === 'id' && nextDir === 'desc') { next.delete('sort'); next.delete('dir') }
        else { next.set('sort', key); next.set('dir', nextDir) }
        return next
      },
      { replace: true },
    )
  }

  // Applies a desk-total tab: sets its type and status filters together.
  function applyView(v: (typeof VIEWS)[number]) {
    setSearch(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, val] of [['type', v.type], ['status', v.status]] as const) {
          if (val) next.set(k, val)
          else next.delete(k)
        }
        return next
      },
      { replace: true },
    )
  }

  // "Clear filters": empties the search box and removes every filter from the URL.
  function clearFilters() {
    setQuery('')
    setSearch({}, { replace: true })
  }

  const totals = useMemo(() => {
    if (!all) return null
    const open = all.filter((r) => r.status === 'open')
    return {
      total: all.length,
      open: open.length,
      lost: open.filter((r) => r.type === 'lost').length,
      found: open.filter((r) => r.type === 'found').length,
      claimed: all.length - open.length,
    }
  }, [all])

  const shown = useMemo(() => {
    if (!rows) return null
    const filtered = status ? rows.filter((r) => r.status === status) : rows
    const sign = dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      const av = a[sort], bv = b[sort]
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv))
      return (cmp || a.id - b.id) * sign
    })
  }, [rows, status, sort, dir])

  const activeView: ViewKey | null =
    VIEWS.find((v) => v.type === type && v.status === status)?.key ?? null

  const filtered = Boolean(q || type || category || status)
  const invalidId = selectedId !== null && !Number.isInteger(selectedId)
  if (invalidId || missing) return <NotFound what="ticket" />

  return (
    <div className={`desk${selectedId !== null ? ' has-ticket' : ''}`}>
      <section className="records" aria-labelledby="records-title">
        <div className="desk-band">
        <header className="records-head">
          {/* the open ticket owns the page's h1 */}
          {selectedId === null ? <h1 id="records-title">Records</h1> : <h2 id="records-title" className="h1-like">Records</h2>}
        </header>

        <div className="toolbar">
          <div className="search">
            <Search size={18} aria-hidden="true" />
            <label htmlFor="search" className="sr-only">Search reports</label>
            <input id="search" type="search" value={query} autoComplete="off" spellCheck={false}
              placeholder="Search item, description or place" onChange={(e) => setQuery(e.target.value)} />
            {query && (
              <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="seg" role="group" aria-label="Type">
            {TYPE_TABS.map((t) => (
              <button key={t.value} type="button" aria-pressed={type === t.value} onClick={() => setParam('type', t.value)}>
                {t.label}
              </button>
            ))}
          </div>
          <label htmlFor="filter-category" className="sr-only">Category</label>
          <select id="filter-category" className="select" value={category} onChange={(e) => setParam('category', e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {filtered && <button type="button" className="link-btn" onClick={clearFilters}>Clear filters</button>}
        </div>

        <div className="views" role="group" aria-label="Desk totals">
          {VIEWS.map((v) => {
            return (
              <ViewTab key={v.key} label={v.label} count={totals ? totals[v.key] : null}
                pressed={activeView === v.key} onClick={() => applyView(v)} />
            )
          })}
        </div>
        </div>

        <div className="table-wrap" aria-live="polite" aria-busy={rows === null}>
          {error ? (
            <div className="empty">
              <TriangleAlert size={28} aria-hidden="true" />
              <p className="empty-title">Can’t reach the records</p>
              <p>{error}</p>
              <button type="button" className="btn" onClick={refresh}>Try again</button>
            </div>
          ) : shown && shown.length === 0 ? (
            <div className="empty">
              <EmptyArt kind={filtered ? 'missing' : 'empty'} />
              {filtered ? (
                <>
                  <p className="empty-title">No tickets match</p>
                  <p>Try another word, or clear the filters to see every record.</p>
                  <button type="button" className="btn" onClick={clearFilters}>Clear filters</button>
                </>
              ) : (
                <>
                  <p className="empty-title">No tickets on file</p>
                  <p>Log the first lost or found item and it will appear here.</p>
                  <Link className="btn btn-primary" to="/reports/new"><Plus size={17} aria-hidden="true" /> Log item</Link>
                </>
              )}
            </div>
          ) : (
            <table className="table">
              <caption className="sr-only">Lost and found reports</caption>
              <thead>
                <tr>
                  {COLUMNS.map((c) => {
                    const active = sort === c.key
                    const Icon = !active ? ChevronsUpDown : dir === 'asc' ? ArrowUp : ArrowDown
                    return (
                      <th key={c.key} scope="col" className={c.className}
                        aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" className="th-btn" onClick={() => toggleSort(c.key)}>
                          {c.label} <Icon size={14} aria-hidden="true" />
                        </button>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {shown === null
                  ? Array.from({ length: 6 }, (_, i) => (
                      <tr key={i} className="row-skel"><td colSpan={6}><div className="skel skel-line" /></td></tr>
                    ))
                  : shown.map((r, i) => (
                      <tr key={r.id} style={{ '--i': Math.min(i, 10) } as CSSProperties} className={`row${r.id === selectedId ? ' is-selected' : ''}${r.status === 'claimed' ? ' is-claimed' : ''}`}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('a')) return
                          navigate(`/reports/${r.id}${qs ? `?${qs}` : ''}`)
                        }}>
                        <td className="col-ticket num">{ticketNo(r.id)}</td>
                        <td className="col-item">
                          <div className="item-cell">
                          <span className="cat-icon"><CategoryIcon category={r.category} size={18} /></span>
                          <span className="item-text">
                            <Link to={`/reports/${r.id}${qs ? `?${qs}` : ''}`} className="item-link"
                              aria-current={r.id === selectedId ? 'true' : undefined}>{r.item_name}</Link>
                            <span className="item-sub">{r.category}</span>
                          </span>
                          </div>
                        </td>
                        <td className="col-where">{r.location}</td>
                        <td className="col-type"><TypeChip type={r.type} /></td>
                        <td className="col-date num">{formatDate(r.date)}</td>
                        <td className="col-status"><StatusChip status={r.status} /></td>
                      </tr>
                    ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {selectedId !== null && (
        <TicketPanel key={selectedId} id={selectedId} closeTo={listPath} onChanged={refresh} onMissing={() => setMissing(true)} />
      )}
    </div>
  )
}
