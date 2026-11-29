import { Plus, Search } from 'lucide-react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import Toast from './components/Toast'
import EditReport from './pages/EditReport'
import NewReport from './pages/NewReport'
import NotFound from './pages/NotFound'
import ReportDetail from './pages/ReportDetail'
import ReportList from './pages/ReportList'

export default function App() {
  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark" aria-hidden="true"><Search size={18} strokeWidth={2.5} /></span>
            <span>Campus Lost <span className="amp">&amp;</span> Found</span>
          </Link>
          <nav aria-label="Main">
            <NavLink to="/" end className="nav-link">Browse</NavLink>
            <NavLink to="/reports/new" className="button button-primary">
              <Plus size={18} aria-hidden="true" /> <span>Post a report</span>
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="main">
        <Routes>
          <Route path="/" element={<ReportList />} />
          <Route path="/reports/new" element={<NewReport />} />
          <Route path="/reports/:id" element={<ReportDetail />} />
          <Route path="/reports/:id/edit" element={<EditReport />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container">
          Campus Lost &amp; Found · CS 315 Internet Programming, Fall 2026 · Truman State University
        </div>
      </footer>
      <Toast />
    </div>
  )
}
