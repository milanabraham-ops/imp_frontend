import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

// A global switch, not a separate login. Flipping it on tags everything this account creates
// from then on as Beta data (see backend isTestData/betaMode), scoped out of every real view and
// into the Beta ones instead. Resets to off on every real login (see User.betaMode), so it can
// never be left on by accident across sessions.
export default function BetaToggle() {
  const { user, setBetaMode } = useAuth()
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)

  if (!user) return null

  const toggle = async () => {
    setBusy(true)
    try {
      await setBetaMode(!user.betaMode)
    } catch (err) {
      showToast(err.message || 'Could not update Beta mode', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      className={`btn-sm beta-toggle ${user.betaMode ? 'active' : ''}`}
      onClick={toggle}
      disabled={busy}
      title={user.betaMode ? 'Beta mode is on, click to go back to real data' : 'Turn on Beta mode to test without touching real data'}
    >
      <i className="ti ti-flask"></i> Beta{user.betaMode && ' On'}
    </button>
  )
}
