import { Plus, Tag } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Toast from './components/Toast'
import EditReport from './pages/EditReport'
import Home from './pages/Home'
import NewReport from './pages/NewReport'
import NotFound from './pages/NotFound'
import Records from './pages/Records'
import Slides from './pages/Slides'
import Team from './pages/Team'

// App shell: the top bar (brand, Records, Slides, Team, Log item) and the page routes. Every screen renders inside <main>.
export default function App() {
  const { pathname } = useLocation()
  // index.html ships the home page's canonical URL; point it at the page being shown.
  useEffect(() => {
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `https://campus-lost-found-cs315.vercel.app${pathname}`)
  }, [pathname])
  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="shell">
        <div className="shell-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true"><Tag size={17} strokeWidth={2.25} /></span>
            <span className="brand-name">Campus Lost &amp; Found</span>
          </Link>
          <nav className="shell-nav" aria-label="Main">
            <NavLink to="/records" className="shell-link">Records</NavLink>
            <NavLink to="/slides" className="shell-link shell-link-extra">Slides</NavLink>
            <NavLink to="/team" className="shell-link shell-link-extra">Team</NavLink>
            <Link to="/reports/new" className="btn btn-shell" aria-label="Log item">
              <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
              <span className="btn-shell-label">Log item</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className={pathname === '/' ? 'main main-home' : pathname === '/slides' ? 'main main-wide' : 'main'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/records" element={<Records />} />
          <Route path="/reports/new" element={<NewReport />} />
          <Route path="/reports/:id" element={<Records />} />
          <Route path="/reports/:id/edit" element={<EditReport />} />
          <Route path="/slides" element={<Slides />} />
          <Route path="/team" element={<Team />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Toast />
    </div>
  )
}
