// Dates come as YYYY-MM-DD. Build a local date so the day doesn't shift in other time zones.
function parseDay(value: string): Date | null {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  return y && m && d ? new Date(y, m - 1, d) : null
}

// "2026-11-27" -> "Nov 27, 2026". Returns the raw value if it isn't a date.
export function formatDate(value: string): string {
  const day = parseDay(value)
  return day
    ? day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : value
}

// "Today", "Yesterday", "3 days ago", or the date once it's more than a week old.
export function relativeDay(value: string, now = new Date()): string {
  const day = parseDay(value)
  if (!day) return value
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = Math.round((today.getTime() - day.getTime()) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff > 1 && diff < 7) return `${diff} days ago`
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// created_at comes from SQLite's CURRENT_TIMESTAMP, which is UTC without a "Z"
// (e.g. "2026-11-29 00:26:57"). Treat it as UTC so it shows the right local day.
export function formatTimestamp(value: string): string {
  const d = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`)
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Every report is shown as a claim ticket number, e.g. id 5 -> "LF-0005".
export function ticketNo(id: number): string {
  return `LF-${String(id).padStart(4, '0')}`
}

// Builds the Email link. The address is encoded so a "?" or "&" typed into the contact
// field can't add its own subject, body or extra recipients to the message.
export function mailtoHref(email: string, subject: string): string {
  return `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}`
}
