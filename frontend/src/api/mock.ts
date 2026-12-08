import type { Report, ReportFilters, ReportInput } from '../types'
import { validateReport } from '../validation'
import { ApiError } from './errors'

// Same sample data as backend/seed.py, so mock mode looks like the real demo.
const seed: Report[] = [
  ['lost', 'Black Umbrella', 'Umbrella', 'Black Umbrella with Truman Logo in Presidential room', 'Pickler Memorial Library', '2026-11-10', 'student1@example.com'],
  ['found', 'Blue Water Bottle', 'Water Bottle', 'Blue Oala Water Bottle with flamingo sticker', 'Violette Hall 1236', '2026-11-12', 'student2@example.com'],
  ['lost', 'Car Keys', 'Keys', 'Toyota key fob on a red lanyard.', 'Student Union Building', '2026-11-15', 'student3@example.com'],
  ['found', 'Gray Hoodie', 'Clothing', 'Gray hoodie, size medium, left on a chair.', 'Magruder Hall', '2026-11-18', 'student4@example.com'],
  ['lost', 'Scientific Calculator', 'Electronics', 'TI-84 calculator with initials on the back.', 'Ophelia Parrish', '2026-11-20', 'student5@example.com'],
].map(([type, item_name, category, description, location, date, contact_email], i) => ({
  id: i + 1, type: type as Report['type'], item_name, category, description, location, date, contact_email,
  status: 'open' as const, created_at: `${date} 12:00:00`,
}))

let reports: Report[] = structuredClone(seed)
let nextId = seed.length + 1

const reply = <T>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(structuredClone(value)), 120))

// Returns the report with this id, or throws a 404 like the real API.
function find(id: number): Report {
  const report = reports.find((r) => r.id === id)
  if (!report) throw new ApiError(404, `Report ${id} not found.`)
  return report
}

// Runs the shared form rules and throws a 400 with field errors, like the real API.
function check(input: ReportInput) {
  const errors = validateReport(input)
  if (Object.keys(errors).length) throw new ApiError(400, 'Validation failed.', errors as Record<string, string>)
}

// Puts the fake records back to the starting data (used between tests).
export function resetMock() {
  reports = structuredClone(seed)
  nextId = seed.length + 1
}

// Follows the same contract as backend/app.py (status codes, sort order, error shape).
export const mockApi = {
  async list(filters: ReportFilters = {}) {
    const type = filters.type?.toLowerCase()
    if (type && type !== 'lost' && type !== 'found')
      throw new ApiError(400, 'Validation failed.', { type: "type filter must be 'lost' or 'found'." })
    const q = filters.q?.toLowerCase().trim()
    const result = reports
      .filter((r) => !type || r.type === type)
      .filter((r) => !filters.category || r.category.toLowerCase() === filters.category.toLowerCase())
      .filter((r) => !q || [r.item_name, r.description, r.location].some((f) => f.toLowerCase().includes(q)))
      .sort((a, b) => b.id - a.id)
    return reply(result)
  },
  async get(id: number) {
    return reply(find(id))
  },
  async create(input: ReportInput) {
    check(input)
    const report: Report = {
      ...input, id: nextId++, status: 'open',
      created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
    }
    reports.push(report)
    return reply(report)
  },
  async update(id: number, input: ReportInput) {
    const report = find(id)
    check(input)
    Object.assign(report, input)
    return reply(report)
  },
  async claim(id: number) {
    const report = find(id)
    report.status = 'claimed'
    return reply(report)
  },
  async remove(id: number) {
    find(id)
    reports = reports.filter((r) => r.id !== id)
    return reply({ message: `Report ${id} deleted.` })
  },
}
