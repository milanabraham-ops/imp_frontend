import { useState } from 'react'
import { API_URL } from '../../context/AuthContext'
import { apiFetch } from '../../lib/apiFetch'
import { useToast } from '../../context/ToastContext'
import { isMine } from '../../lib/isMine'
import { normalize, ONBOARDING_COLUMNS } from './onboardingHelpers'

// Every mutation an onboarding request can trigger: take-over/reassign/release, and the
// drag-drop rule for moving a card between stages. Same split/shape as useIntegrationActions.js.
export function useOnboardingActions({ setRequests, user }) {
  const { showToast } = useToast()
  const [savingId, setSavingId] = useState(null)

  const canDragOnboarding = (card) =>
    user?.role === 'admin' || (Boolean(card.assignedTo) && isMine(card.assignedTo, user?.name))

  const saveFields = async (request, updates, successMessage = 'Saved.') => {
    setRequests((prev) => prev.map((r) => (r._id === request._id ? { ...r, ...updates } : r)))
    setSavingId(request._id)
    try {
      const res = await apiFetch(`${API_URL}/onboarding-requests/${request._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save change')
      showToast(successMessage)
      return true
    } catch (err) {
      const message = err.message || 'Failed to save change'
      showToast(message, 'error')
      const revert = Object.fromEntries(Object.keys(updates).map((k) => [k, request[k]]))
      setRequests((prev) => prev.map((r) => (r._id === request._id ? { ...r, ...revert } : r)))
      return false
    } finally {
      setSavingId(null)
    }
  }

  const takeOver = (request) => saveFields(request, { assignedTo: user.name })

  const reassign = (request, value) => saveFields(request, { assignedTo: value })

  const handleDrop = (card, columnKey) => {
    if (!canDragOnboarding(card)) return
    const col = ONBOARDING_COLUMNS.find((c) => c.key === columnKey)
    if (!col || normalize(card.status) === normalize(col.status)) return
    saveFields(card, { status: col.status })
  }

  return {
    savingId,
    canDragOnboarding,
    takeOver,
    reassign,
    handleDrop,
  }
}
