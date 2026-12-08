import type { Report } from '../types'

// Small "Lost" / "Found" label shown in the table and on tickets.
export function TypeChip({ type }: { type: Report['type'] }) {
  return <span className={`chip chip-${type}`}>{type === 'lost' ? 'Lost' : 'Found'}</span>
}

// "Open" / "Claimed" label with a dot, shown in the Status column.
export function StatusChip({ status }: { status: Report['status'] }) {
  return (
    <span className={`status status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {status === 'claimed' ? 'Claimed' : 'Open'}
    </span>
  )
}
