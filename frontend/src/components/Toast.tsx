import { CircleCheck, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// Shows a short confirmation passed through navigation state:
// navigate(path, { state: { toast: '...' } })
export default function Toast() {
  const location = useLocation()
  const navigate = useNavigate()
  const message = (location.state as { toast?: string } | null)?.toast
  const [visible, setVisible] = useState<string | undefined>(message)

  useEffect(() => {
    if (!message) return
    setVisible(message)
    // clear it from history so a refresh doesn't show it again
    navigate(location.pathname + location.search, { replace: true, state: null })
    const t = setTimeout(() => setVisible(undefined), 4000)
    return () => clearTimeout(t)
  }, [message]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {visible && (
        <div className="toast">
          <CircleCheck size={18} aria-hidden="true" />
          <span>{visible}</span>
          <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => setVisible(undefined)}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
