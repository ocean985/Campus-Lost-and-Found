// Error thrown by every API call. `status` is the HTTP status (0 = server unreachable).
// `details` holds per-field messages from a 400, e.g. { contact_email: "contact_email is not a valid email address." }
export class ApiError extends Error {
  status: number
  details: Record<string, string>
  constructor(status: number, message: string, details: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.details = details
  }
}
