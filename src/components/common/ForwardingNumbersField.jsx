import { useEffect, useState } from 'react'
import { API_URL } from '../../context/AuthContext'
import { apiFetch } from '../../lib/apiFetch'
import { useToast } from '../../context/ToastContext'

// A main number linked with its forward number, added together as one row, not two independent
// lists. The main number is reference-only; the forward number also gets appended to
// forwardingNumbers (see confirmAdd below), since that's the one that actually needs to ring, same
// field the standalone Forwarding Numbers page's compact row editor/export reads from. Only shown
// once Required? is Yes.
function NumberPairSection({ submission, onChanged }) {
  const { showToast } = useToast()
  const pairs = submission?.numberPairs || []
  // Nothing to show yet on a brand new account, go straight to the entry row instead of making
  // them click + just to see the first pair's fields.
  const [adding, setAdding] = useState(pairs.length === 0)
  const [mainDraft, setMainDraft] = useState('')
  const [forwardDraft, setForwardDraft] = useState('')
  const [busy, setBusy] = useState(false)

  const persist = async (updates) => {
    setBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/submissions/${submission._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save numbers')
      onChanged?.(body)
    } catch (err) {
      showToast(err.message || 'Failed to save numbers', 'error')
    } finally {
      setBusy(false)
    }
  }

  // The forward number is the one that actually needs to be reachable, so it also goes into
  // forwardingNumbers (one per line, same field the standalone Forwarding Numbers page/export
  // reads) , the main number is just reference info and doesn't.
  const confirmAdd = () => {
    const main = mainDraft.trim()
    const forward = forwardDraft.trim()
    if (!main && !forward) return
    setMainDraft('')
    setForwardDraft('')
    setAdding(false)
    const updates = { numberPairs: [...pairs, { main, forward }] }
    if (forward) {
      const existing = submission?.forwardingNumbers || ''
      updates.forwardingNumbers = existing ? `${existing}\n${forward}` : forward
    }
    persist(updates)
  }

  const remove = (index) => {
    if (busy) return
    persist({ numberPairs: pairs.filter((_, i) => i !== index) })
  }

  return (
    <div style={{ marginTop: 16 }}>
      {pairs.map((pair, index) => (
        <div className="qa-checklist-row" key={index}>
          <span className="qa-checklist-item-name">
            {pair.main || '(none)'} (main) - {pair.forward || '(none)'} (temp)
          </span>
          <button
            type="button"
            className="btn-sm danger"
            disabled={busy}
            onClick={() => remove(index)}
            title="Remove this pair"
            aria-label={`Remove ${pair.main || 'number'} / ${pair.forward || 'number'}`}
          >
            <i className="ti ti-trash"></i>
          </button>
        </div>
      ))}
      {adding && (
        <div className="qa-checklist-add-row">
          <input
            type="text"
            className="inline-edit-input"
            placeholder="Main Number"
            value={mainDraft}
            disabled={busy}
            autoFocus
            onChange={(e) => setMainDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                confirmAdd()
              }
            }}
          />
          <input
            type="text"
            className="inline-edit-input"
            placeholder="Forwarding Number"
            value={forwardDraft}
            disabled={busy}
            onChange={(e) => setForwardDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                confirmAdd()
              }
            }}
          />
          <button type="button" className="btn-sm" disabled={busy || (!mainDraft.trim() && !forwardDraft.trim())} onClick={confirmAdd}>
            <i className="ti ti-check"></i>
          </button>
          <button
            type="button"
            className="btn-sm"
            disabled={busy}
            onClick={() => {
              setAdding(false)
              setMainDraft('')
              setForwardDraft('')
            }}
          >
            <i className="ti ti-x"></i>
          </button>
        </div>
      )}
      {!adding && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
          <button type="button" className="btn-sm" disabled={busy} onClick={() => setAdding(true)} title="Add a main/forward number pair">
            <i className="ti ti-plus"></i>
          </button>
        </div>
      )}
    </div>
  )
}

// A plain text field (one number per line), shared by the QA review modal and the standalone
// Forwarding Numbers table (compact mode only, see below), so there's one place that knows how to
// save it rather than two separate copies. Deliberately open to everyone (POC included, unlike
// every other tracked field): saved through the normal PATCH /submissions/:id endpoint, which
// allows it for every role (see submissionController's TRACKING_FIELDS_BY_ROLE/stripTrackingFields).
// The backend de-dupes by digits only on save, so typing the same number in a different format on
// another line just collapses back down instead of listing it twice.
//
// The Yes/No toggle alongside it is the same `forwardingNumberRequired` field the intake wizard's
// own Phone Numbers & Hours step sets, surfaced here too (not just there) so a POC (or staff
// reviewing their account from the submission detail view / QA review) can flip it on later if an
// account that didn't need forwarding turns out to need one after all, then fill in the numbers
// right there. The toggle itself is only shown in non-compact mode: `compact` is only ever used on
// ForwardingNumbersPage's own table, which already filters down to accounts where this is on, so
// repeating the toggle on every row there would just be redundant.
//
// Non-compact (the submission detail view / QA review modal) shows the Main/Forward pair entry
// instead of the raw textarea, the pair's forward number auto-feeds forwardingNumbers (see
// NumberPairSection's confirmAdd) so the compact table/export below keep working unchanged.
export default function ForwardingNumbersField({ submission, onChanged, compact = false }) {
  const { showToast } = useToast()
  const [value, setValue] = useState(submission?.forwardingNumbers || '')
  const [busy, setBusy] = useState(false)
  const [requiredBusy, setRequiredBusy] = useState(false)

  useEffect(() => {
    setValue(submission?.forwardingNumbers || '')
  }, [submission?._id, submission?.forwardingNumbers])

  const dirty = value !== (submission?.forwardingNumbers || '')

  const save = async () => {
    if (!dirty || busy) return
    setBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/submissions/${submission._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forwardingNumbers: value }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save forwarding numbers')
      setValue(body.forwardingNumbers || '')
      onChanged?.(body)
      showToast('Forwarding numbers saved.')
    } catch (err) {
      showToast(err.message || 'Failed to save forwarding numbers', 'error')
    } finally {
      setBusy(false)
    }
  }

  const setRequired = async (required) => {
    if (requiredBusy || required === Boolean(submission?.forwardingNumberRequired)) return
    setRequiredBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/submissions/${submission._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forwardingNumberRequired: required }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save')
      onChanged?.(body)
    } catch (err) {
      showToast(err.message || 'Failed to save', 'error')
    } finally {
      setRequiredBusy(false)
    }
  }

  const required = Boolean(submission?.forwardingNumberRequired)

  return (
    <div className={compact ? 'forwarding-numbers-compact' : 'review-section'}>
      {!compact && (
        <div className="review-section-header">
          <h3>Forwarding Numbers</h3>
        </div>
      )}
      {!compact && (
        <div className="forwarding-required-toggle">
          <span>Required?</span>
          <button type="button" className={`btn-sm${required ? ' active' : ''}`} disabled={requiredBusy} onClick={() => setRequired(true)}>
            Yes
          </button>
          <button type="button" className={`btn-sm${required ? '' : ' active'}`} disabled={requiredBusy} onClick={() => setRequired(false)}>
            No
          </button>
        </div>
      )}
      {compact && (
        <textarea
          className="inline-edit-input forwarding-numbers-textarea"
          placeholder="One forwarding number per line…"
          value={value}
          disabled={busy}
          onChange={(e) => setValue(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              save()
            }
          }}
        />
      )}
      {!compact && !required && <div className="hint">Turn this on to add forwarding numbers for this account.</div>}
      {!compact && required && <NumberPairSection submission={submission} onChanged={onChanged} />}
    </div>
  )
}
