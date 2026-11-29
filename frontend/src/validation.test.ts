import { describe, expect, it } from 'vitest'
import { validateReport } from './validation'
import { formatTimestamp, relativeDay } from './format'
import type { ReportInput } from './types'

const valid: ReportInput = {
  type: 'found', item_name: 'Gray Hoodie', category: 'Clothing',
  description: 'Size medium, left on a chair.', location: 'Magruder Hall',
  date: '2026-11-18', contact_email: 'student4@example.com',
}
const TODAY = '2026-11-28'

// These mirror validate_report() in backend/app.py.
describe('validateReport', () => {
  it('accepts a complete report', () => {
    expect(validateReport(valid, TODAY)).toEqual({})
  })
  it('requires every field the backend requires', () => {
    const blank = { ...valid, item_name: ' ', category: '', description: '', location: '', date: '', contact_email: '' }
    expect(Object.keys(validateReport(blank, TODAY)).sort()).toEqual(
      ['category', 'contact_email', 'date', 'description', 'item_name', 'location'],
    )
  })
  it('rejects a bad email', () => {
    expect(validateReport({ ...valid, contact_email: 'not-an-email' }, TODAY).contact_email).toBeDefined()
    expect(validateReport({ ...valid, contact_email: 'a b@c.com' }, TODAY).contact_email).toBeDefined()
  })
  it('rejects a future date but allows today', () => {
    expect(validateReport({ ...valid, date: '2026-11-29' }, TODAY).date).toBeDefined()
    expect(validateReport({ ...valid, date: TODAY }, TODAY).date).toBeUndefined()
  })
  it('rejects a type other than lost or found', () => {
    expect(validateReport({ ...valid, type: 'stolen' as never }, TODAY).type).toBeDefined()
  })
  it('enforces the same length limits as the backend', () => {
    expect(validateReport({ ...valid, item_name: 'x'.repeat(101) }, TODAY).item_name).toBeDefined()
    expect(validateReport({ ...valid, item_name: 'x'.repeat(100) }, TODAY).item_name).toBeUndefined()
    expect(validateReport({ ...valid, description: 'x'.repeat(1001) }, TODAY).description).toBeDefined()
  })
})

describe('relativeDay', () => {
  const now = new Date(2026, 10, 28, 15, 0)
  it('says Today / Yesterday / N days ago, then the date', () => {
    expect(relativeDay('2026-11-28', now)).toBe('Today')
    expect(relativeDay('2026-11-27', now)).toBe('Yesterday')
    expect(relativeDay('2026-11-25', now)).toBe('3 days ago')
    expect(relativeDay('2026-11-10', now)).toBe('Nov 10')
  })
})

describe('formatTimestamp', () => {
  it('reads SQLite timestamps as UTC', () => {
    const shown = formatTimestamp('2026-11-29 00:26:57')
    const expected = new Date(Date.UTC(2026, 10, 29, 0, 26, 57)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    expect(shown).toBe(expected)
  })
})
