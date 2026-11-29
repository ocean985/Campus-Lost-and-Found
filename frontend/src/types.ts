// Shape of a report exactly as the Flask backend (backend/app.py) returns it.

export type ReportType = 'lost' | 'found'
export type ReportStatus = 'open' | 'claimed'

// The backend accepts any category text; these are the ones the form offers.
// They include every category used in backend/seed.py so the filters match the sample data.
export const CATEGORIES = [
  'Electronics',
  'Keys',
  'Clothing',
  'Bags',
  'ID / Cards',
  'Books',
  'Water Bottle',
  'Umbrella',
  'Jewelry',
  'Other',
] as const

export interface Report {
  id: number
  type: ReportType
  item_name: string
  category: string
  description: string
  location: string
  date: string // YYYY-MM-DD: the day it was lost or found
  contact_email: string
  status: ReportStatus
  created_at: string // set by SQLite, e.g. "2026-11-28 18:04:11" (UTC)
}

// The fields the frontend sends for POST and PUT (same as REQUIRED_FIELDS in app.py).
export type ReportInput = Omit<Report, 'id' | 'status' | 'created_at'>

export interface ReportFilters {
  q?: string
  category?: string
  type?: string
}
