import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useTheme } from '../../context/ThemeContext'

// Persistent reminder while Beta mode is on, so nobody mistakes test data for real data just
// because the rest of the app looks identical. Lets you flip back to the real environment right
// from the bar instead of hunting for the toggle in TopUserBar.
export default function BetaModeBanner() {
  const { user, setBetaMode } = useAuth()
  const { theme } = useTheme()
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)

  if (!user?.betaMode) return null

  const exitBeta = async () => {
    setBusy(true)
    try {
      await setBetaMode(false)
    } catch (err) {
      showToast(err.message || 'Could not turn off Beta mode', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="backend-status-banner beta-mode-banner" data-theme={theme} role="status">
      <i className="ti ti-flask"></i>
      You are in the test environment. Nothing here affects real data.
      <button type="button" className="beta-mode-banner-exit" onClick={exitBeta} disabled={busy}>
        {busy ? 'Switching...' : 'Go to real environment'}
      </button>
    </div>
  )
}
