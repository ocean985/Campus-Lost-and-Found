import type { ReportInput } from './types'

export type FieldErrors = Partial<Record<keyof ReportInput, string>>

// Same rules as validate_report() in backend/app.py. The backend still checks
// everything, so a request sent from Postman with bad data gets a 400.
export const MAX_LENGTHS: Partial<Record<keyof ReportInput, number>> = {
  item_name: 100,
  category: 50,
  description: 1000,
  location: 200,
  contact_email: 254,
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

// Today's date as YYYY-MM-DD in the user's time zone (dates can't be in the future).
export function todayISO(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Checks a report before it is sent; returns a message per invalid field (empty object = valid).
export function validateReport(input: ReportInput, today: string = todayISO()): FieldErrors {
  const errors: FieldErrors = {}
  if (input.type !== 'lost' && input.type !== 'found') errors.type = 'Choose lost or found.'
  if (!input.item_name.trim()) errors.item_name = 'What’s the item? A few words is fine.'
  if (!input.category) errors.category = 'Pick a category.'
  if (!input.description.trim()) errors.description = 'Add a few details so the owner can recognise it.'
  if (!input.location.trim()) errors.location = 'Where was it lost or found?'
  if (!input.date) errors.date = 'Pick a date.'
  else if (input.date > today) errors.date = 'The date can’t be in the future.'
  if (!input.contact_email.trim()) errors.contact_email = 'Add an email so people can reach you.'
  else if (!EMAIL_RE.test(input.contact_email.trim()))
    errors.contact_email = 'That email doesn’t look right. Check for typos.'

  for (const [field, limit] of Object.entries(MAX_LENGTHS) as [keyof ReportInput, number][]) {
    if (!errors[field] && input[field].trim().length > limit)
      errors[field] = `Keep this under ${limit} characters.`
  }
  return errors
}
