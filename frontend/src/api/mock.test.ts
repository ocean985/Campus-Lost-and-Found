import { beforeEach, describe, expect, it } from 'vitest'
import { mockApi, resetMock } from './mock'
import type { ReportInput } from '../types'

const input: ReportInput = {
  type: 'lost', item_name: 'Red umbrella', category: 'Umbrella', description: 'Folding, red',
  location: 'Magruder Hall', date: '2026-11-01', contact_email: 'alex@truman.edu',
}

// The mock must behave like backend/app.py so mock mode doesn't hide bugs.
describe('mock API matches the backend contract', () => {
  beforeEach(() => resetMock())

  it('lists newest first', async () => {
    const ids = (await mockApi.list()).map((r) => r.id)
    expect(ids).toEqual([...ids].sort((a, b) => b - a))
  })
  it('filters by type, category (any case) and keyword', async () => {
    expect((await mockApi.list({ type: 'found' })).every((r) => r.type === 'found')).toBe(true)
    expect((await mockApi.list({ category: 'keys' })).map((r) => r.item_name)).toEqual(['Car Keys'])
    expect((await mockApi.list({ q: 'violette' })).map((r) => r.item_name)).toEqual(['Blue Water Bottle'])
  })
  it('returns 400 for a bad type filter', async () => {
    await expect(mockApi.list({ type: 'stolen' })).rejects.toMatchObject({ status: 400 })
  })
  it('returns 400 with per-field details for bad input', async () => {
    await expect(mockApi.create({ ...input, contact_email: 'nope' })).rejects.toMatchObject({
      status: 400,
      details: { contact_email: expect.any(String) },
    })
  })
  it('creates, updates, claims and deletes', async () => {
    const created = await mockApi.create(input)
    expect(created.status).toBe('open')
    expect((await mockApi.update(created.id, { ...input, item_name: 'Blue umbrella' })).item_name).toBe('Blue umbrella')
    expect((await mockApi.claim(created.id)).status).toBe('claimed')
    await mockApi.remove(created.id)
    await expect(mockApi.get(created.id)).rejects.toMatchObject({ status: 404 })
  })
})
