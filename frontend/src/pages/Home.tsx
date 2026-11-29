import { ArrowRight, CircleCheck, MapPin, PackagePlus, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/reports'
import CampusMap from '../components/CampusMap'
import CategoryIcon from '../components/CategoryIcon'
import { StatusChip, TypeChip } from '../components/Chips'
import Stamp from '../components/Stamp'
import { formatDate, relativeDay, ticketNo } from '../format'
import { useCountUp, useReveal } from '../hooks/motion'
import type { Report } from '../types'

function Count({ value, label, tone }: { value: number | null; label: string; tone?: string }) {
  const shown = useCountUp(value)
  return (
    <div className={`hero-count${tone ? ` tone-${tone}` : ''}`}>
      <dd>{shown ?? '–'}</dd>
      <dt>{label}</dt>
    </div>
  )
}

const STEPS = [
  { n: '1', verb: 'Log', op: 'Create', method: 'POST', icon: PackagePlus,
    text: 'Someone hands in a water bottle. The desk logs it in under a minute and it gets a ticket number.' },
  { n: '2', verb: 'Find', op: 'Read', method: 'GET', icon: Search,
    text: 'The owner searches by item, building or category, or filters to what’s still waiting.' },
  { n: '3', verb: 'Claim', op: 'Update', method: 'PATCH', icon: CircleCheck,
    text: 'They pick it up. The ticket is stamped claimed and moves to Returned.' },
  { n: '4', verb: 'Clear', op: 'Delete', method: 'DELETE', icon: Trash2,
    text: 'Old or duplicate tickets are voided and removed from the records.' },
]

export default function Home() {
  const navigate = useNavigate()
  const [reports, setReports] = useState<Report[] | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const stepsRef = useReveal<HTMLElement>()
  const recentRef = useReveal<HTMLElement>()
  const mapRef = useReveal<HTMLElement>()
  const ctaRef = useReveal<HTMLElement>()

  useEffect(() => {
    document.title = 'Campus Lost & Found'
    api.list().then(setReports).catch((e: Error) => setError(e.message))
  }, [])

  const totals = useMemo(() => {
    if (!reports) return null
    const open = reports.filter((r) => r.status === 'open')
    return {
      total: reports.length,
      found: open.filter((r) => r.type === 'found').length,
      lost: open.filter((r) => r.type === 'lost').length,
      claimed: reports.length - open.length,
    }
  }, [reports])

  const latest = reports?.[0] ?? null
  const recent = reports?.slice(0, 4) ?? []

  function submit(e: FormEvent) {
    e.preventDefault()
    navigate(q.trim() ? `/records?q=${encodeURIComponent(q.trim())}` : '/records')
  }

  return (
    <div className="home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-inner">
          <div className="hero-copy">
            <h1 id="hero-title">
              <span className="hero-line">Lost it?</span>
              <span className="hero-line hero-line-2">Found it?</span>
            </h1>
            <p className="hero-sub">
              Every item handed in on campus gets a numbered ticket in one database. Search it, claim it, done.
            </p>
            <form className="hero-search" role="search" onSubmit={submit}>
              <Search size={20} aria-hidden="true" />
              <label htmlFor="hero-q" className="sr-only">Search the records</label>
              <input id="hero-q" type="search" value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Search for your umbrella, keys, hoodie…" autoComplete="off" />
              <button type="submit" className="btn btn-hero">Search</button>
            </form>
            <div className="hero-actions">
              <Link to="/reports/new" className="btn btn-hero-solid"><Plus size={18} aria-hidden="true" /> Log an item</Link>
              <Link to="/records" className="btn btn-hero-ghost">Open the records <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>

          {latest && (
            <Link to={`/reports/${latest.id}`} className="hero-ticket">
              <div className="mini-stub">
                <span className="mini-no">{ticketNo(latest.id)}</span>
                <TypeChip type={latest.type} />
              </div>
              <div className="mini-body">
                {latest.status === 'claimed' && <Stamp kind="claimed" animate />}
                <span className="mini-cat"><CategoryIcon category={latest.category} size={18} /> {latest.category}</span>
                <span className="mini-name">{latest.item_name}</span>
                <span className="mini-meta"><MapPin size={14} aria-hidden="true" /> {latest.location}</span>
                <span className="mini-meta">{latest.type === 'lost' ? 'Lost' : 'Found'} {formatDate(latest.date)}</span>
              </div>
              <span className="hero-ticket-cap">Latest ticket</span>
            </Link>
          )}
        </div>

        <dl className="hero-counts" aria-label="Live desk totals" aria-live="polite">
          <Count value={totals?.total ?? null} label="On file" />
          <Count value={totals?.found ?? null} label="Waiting for owner" tone="found" />
          <Count value={totals?.lost ?? null} label="Still missing" tone="lost" />
          <Count value={totals?.claimed ?? null} label="Returned" tone="claimed" />
        </dl>
        {error && <p className="hero-error" role="alert">Live totals unavailable: {error}</p>}
      </section>

      <section ref={stepsRef} className="section steps" aria-labelledby="steps-title">
        <h2 id="steps-title" className="section-title">One ticket, four moves</h2>
        <p className="section-sub">Each step is one operation on the reports table.</p>
        <ol className="coupons">
          {STEPS.map(({ n, verb, op, method, icon: Icon, text }) => (
            <li key={verb} className="coupon">
              <div className="coupon-stub">
                <span className="coupon-n" aria-hidden="true">{n}</span>
                <span className="coupon-op">{op} · <code>{method}</code></span>
              </div>
              <div className="coupon-body">
                <Icon size={28} strokeWidth={1.8} aria-hidden="true" />
                <h3>{verb}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section ref={recentRef} className="section recent" aria-labelledby="recent-title">
        <div className="section-head">
          <h2 id="recent-title" className="section-title">Just logged</h2>
          <Link to="/records" className="section-link">All records <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {reports && recent.length === 0 ? (
          <p className="section-sub">Nothing on file yet. <Link to="/reports/new">Log the first item.</Link></p>
        ) : (
          <ul className="minis">
            {(reports ? recent : Array.from({ length: 4 }, () => null)).map((r, i) => (
              <li key={r?.id ?? i}>
                {r ? (
                  <Link to={`/reports/${r.id}`} className={`mini${r.status === 'claimed' ? ' is-claimed' : ''}`}>
                    <div className="mini-stub">
                      <span className="mini-no">{ticketNo(r.id)}</span>
                      <TypeChip type={r.type} />
                    </div>
                    <div className="mini-body">
                      <span className="mini-cat"><CategoryIcon category={r.category} size={16} /> {r.category}</span>
                      <span className="mini-name">{r.item_name}</span>
                      <span className="mini-meta"><MapPin size={14} aria-hidden="true" /> {r.location}</span>
                      <span className="mini-foot"><StatusChip status={r.status} /> <span>{relativeDay(r.date)}</span></span>
                    </div>
                  </Link>
                ) : (
                  <div className="mini mini-skel"><div className="skel skel-title" /><div className="skel skel-line w-80" /></div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section ref={mapRef} className="section where" aria-labelledby="where-title">
        <h2 id="where-title" className="section-title">Where things turn up</h2>
        <p className="section-sub">Open tickets by building, live from the records.</p>
        <div className="where-grid">
          <CampusMap reports={reports ?? []} />
          <aside className="desk-log" aria-labelledby="log-title">
            <h3 id="log-title">Desk log</h3>
            <ol>
              {(reports ?? []).slice(0, 6).map((r) => (
                <li key={r.id}>
                  <Link to={`/reports/${r.id}`}>
                    <span className="log-no">{ticketNo(r.id)}</span>
                    <span className="log-text">
                      <strong>{r.item_name}</strong> {r.status === 'claimed' ? 'claimed' : r.type === 'found' ? 'handed in' : 'reported lost'}
                      <span className="log-where">{r.location}</span>
                    </span>
                    <span className="log-when">{relativeDay(r.date)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      <section ref={ctaRef} className="cta" aria-labelledby="cta-title">
        <h2 id="cta-title">Found something?</h2>
        <p>Log it now. The owner can search for it before they’ve even left the building.</p>
        <Link to="/reports/new" className="btn btn-hero-solid btn-lg"><Plus size={18} aria-hidden="true" /> Log an item</Link>
      </section>

      <footer className="site-foot">
        <span>Campus Lost &amp; Found</span>
        <span>CS 315 Internet Programming · Fall 2026 · Truman State University</span>
        <span>React · Flask · SQLite</span>
      </footer>
    </div>
  )
}
