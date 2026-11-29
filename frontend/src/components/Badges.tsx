import { CircleCheck } from 'lucide-react'
import type { Report } from '../types'

export function TypeBadge({ type }: { type: Report['type'] }) {
  return <span className={`pill pill-${type}`}>{type === 'lost' ? 'Lost' : 'Found'}</span>
}

export function ClaimedBadge() {
  return (
    <span className="pill pill-claimed">
      <CircleCheck size={14} aria-hidden="true" /> Claimed
    </span>
  )
}
