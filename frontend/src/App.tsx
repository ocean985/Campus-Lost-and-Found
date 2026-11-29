import { Plus, Tag } from 'lucide-react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import Toast from './components/Toast'
import EditReport from './pages/EditReport'
import NewReport from './pages/NewReport'
import NotFound from './pages/NotFound'
import Records from './pages/Records'

export default function App() {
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
            <NavLink to="/" end className="shell-link">Records</NavLink>
            <Link to="/reports/new" className="btn btn-shell" aria-label="Log item">
              <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
              <span className="btn-shell-label">Log item</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="main">
        <Routes>
          <Route path="/" element={<Records />} />
          <Route path="/reports/new" element={<NewReport />} />
          <Route path="/reports/:id" element={<Records />} />
          <Route path="/reports/:id/edit" element={<EditReport />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Toast />
    </div>
  )
}
