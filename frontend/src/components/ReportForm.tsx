import { PackageCheck, PackageSearch } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../api/errors'
import { CATEGORIES, type ReportInput } from '../types'
import { MAX_LENGTHS, todayISO, validateReport, type FieldErrors } from '../validation'

const EMPTY: ReportInput = {
  type: 'found',
  item_name: '',
  category: '',
  description: '',
  location: '',
  date: '',
  contact_email: '',
}

interface Props {
  initial?: ReportInput
  submitLabel: string
  onSubmit: (input: ReportInput) => Promise<void>
}

// The Log item / Edit form. Checks every field in the browser first (same rules as the backend),
// then calls onSubmit; if the API still returns 400, its field errors are shown under each field.
export default function ReportForm({ initial = EMPTY, submitLabel, onSubmit }: Props) {
  const [values, setValues] = useState<ReportInput>(initial)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Keep a category that isn't in our list (e.g. typed in Postman) selectable when editing.
  const categories: string[] = [...CATEGORIES]
  if (initial.category && !categories.some((c) => c.toLowerCase() === initial.category.toLowerCase()))
    categories.unshift(initial.category)

  // Updates one field and clears that field's error message as soon as the user changes it.
  function set<K extends keyof ReportInput>(key: K, value: ReportInput[K]) {
    setValues((v) => ({ ...v, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  // Moves keyboard focus to the first field with an error, so screen-reader users hear it.
  function focusFirst(found: FieldErrors) {
    const first = Object.keys(found)[0]
    if (first) document.getElementById(`field-${first}`)?.focus()
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, v.trim()]),
    ) as unknown as ReportInput
    const found = validateReport(trimmed)
    setErrors(found)
    if (Object.keys(found).length) return focusFirst(found)

    setServerError('')
    setSubmitting(true)
    try {
      await onSubmit(trimmed)
    } catch (err) {
      // A 400 from Flask lists the bad fields in `details`; show each one under its field.
      if (err instanceof ApiError && Object.keys(err.details).length) {
        setErrors(err.details as FieldErrors)
        focusFirst(err.details as FieldErrors)
      }
      setServerError(err instanceof Error ? err.message : 'Something went wrong. Try again.')
      setSubmitting(false)
    }
  }

  const field = (key: keyof ReportInput) => ({
    id: `field-${key}`,
    name: key,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `error-${key}` : undefined,
  })
  const error = (key: keyof ReportInput) =>
    errors[key] ? <p className="field-error" id={`error-${key}`}>{errors[key]}</p> : null

  const lost = values.type === 'lost'

  return (
    <form className="sheet" onSubmit={handleSubmit} noValidate>
      {serverError && <div className="alert" role="alert">{serverError}</div>}

      <fieldset className="field">
        <legend className="label">Report type</legend>
        <div className="type-pick">
          <label className="type-opt">
            <input type="radio" name="type" value="found" checked={!lost} onChange={() => set('type', 'found')} />
            <span className="type-card type-card-found">
              <PackageCheck size={20} aria-hidden="true" />
              <span className="type-name">Found item</span>
              <span className="type-hint">Handed in to the desk</span>
            </span>
          </label>
          <label className="type-opt">
            <input type="radio" name="type" value="lost" checked={lost} onChange={() => set('type', 'lost')} />
            <span className="type-card type-card-lost">
              <PackageSearch size={20} aria-hidden="true" />
              <span className="type-name">Lost item</span>
              <span className="type-hint">Someone is looking for it</span>
            </span>
          </label>
        </div>
        {error('type')}
      </fieldset>

      <div className="field">
        <label className="label" htmlFor="field-item_name">Item</label>
        <input {...field('item_name')} value={values.item_name} maxLength={MAX_LENGTHS.item_name}
          placeholder="Black umbrella" onChange={(e) => set('item_name', e.target.value)} />
        {error('item_name')}
      </div>

      <div className="field-row">
        <div className="field">
          <label className="label" htmlFor="field-category">Category</label>
          <select {...field('category')} className="select" value={values.category} onChange={(e) => set('category', e.target.value)}>
            <option value="">Choose a category</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {error('category')}
        </div>
        <div className="field">
          <label className="label" htmlFor="field-date">{lost ? 'Date lost' : 'Date found'}</label>
          <input {...field('date')} type="date" max={todayISO()} value={values.date}
            onChange={(e) => set('date', e.target.value)} />
          {error('date')}
        </div>
      </div>

      <div className="field">
        <label className="label" htmlFor="field-location">{lost ? 'Last seen at' : 'Found at'}</label>
        <input {...field('location')} value={values.location} maxLength={MAX_LENGTHS.location}
          placeholder="Building and room, e.g. Violette Hall 1236" onChange={(e) => set('location', e.target.value)} />
        {error('location')}
      </div>

      <div className="field">
        <div className="label-row">
          <label className="label" htmlFor="field-description">Description</label>
          <span className="counter num" aria-hidden="true">{values.description.length}/{MAX_LENGTHS.description}</span>
        </div>
        <textarea {...field('description')} rows={4} value={values.description} maxLength={MAX_LENGTHS.description}
          placeholder="Colour, brand, stickers, initials: anything that proves whose it is"
          onChange={(e) => set('description', e.target.value)} />
        {error('description')}
      </div>

      <div className="field">
        <label className="label" htmlFor="field-contact_email">Contact email</label>
        <input {...field('contact_email')} type="email" autoComplete="email" inputMode="email" spellCheck={false}
          value={values.contact_email} maxLength={MAX_LENGTHS.contact_email}
          placeholder="name@truman.edu" onChange={(e) => set('contact_email', e.target.value)} />
        <p className="hint">Who to contact about this item. Anyone who visits the site can see it.</p>
        {error('contact_email')}
      </div>

      <div className="sheet-foot">
        <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
