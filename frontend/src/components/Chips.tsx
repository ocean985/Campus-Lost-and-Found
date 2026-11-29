import type { Report } from '../types'

export function TypeChip({ type }: { type: Report['type'] }) {
  return <span className={`chip chip-${type}`}>{type === 'lost' ? 'Lost' : 'Found'}</span>
}

export function StatusChip({ status }: { status: Report['status'] }) {
  return (
    <span className={`status status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {status === 'claimed' ? 'Claimed' : 'Open'}
    </span>
  )
}
