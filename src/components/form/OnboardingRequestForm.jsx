import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL } from '../../context/AuthContext'
import { apiFetch } from '../../lib/apiFetch'
import { useToast } from '../../context/ToastContext'
import ComboBoxInput from './ui/ComboBoxInput'
import MessageComposeModal from '../common/MessageComposeModal'
import { TIMEZONES } from '../../data/options'

const BLANK = {
  type: '',
  accountId: '',
  accountName: '',
  accountUrl: '',
  domain: '',
  locationName: '',
  timezone: '',
}

// A POC raising a request to onboard a brand-new account, separate from the regular intake
// wizard (FormWizard). No market/environment/PMS config here, just enough for whoever picks it
// up (Onboarding Pipeline) to go create the account. Required fields differ by type and are
// marked with * rather than spelled out, same convention as the intake wizard's own fields.
export default function OnboardingRequestForm({ onCancel }) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [data, setData] = useState(BLANK)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [composeOpen, setComposeOpen] = useState(false)
  const [message, setMessage] = useState('')

  const update = (key, value) => setData((d) => ({ ...d, [key]: value }))

  const canSubmit =
    data.type === 'carestack'
      ? Boolean(data.accountId.trim() && data.accountName.trim() && data.accountUrl.trim())
      : data.type === 'voicestack'
        ? Boolean(data.accountName.trim() && data.domain.trim())
        : false

  // Posted to the POC space same as every other POC-facing Chat message, question phrasing
  // rather than a flat announcement since staff there need to actually say yes before this gets
  // worked. CSVS/VS match the "CS Voicestack"/"Voicestack" environment labels used elsewhere in
  // the app (see ForwardingNumbersPage's badge). CareStack onboarding implies a CS Voicestack
  // account, Voicestack onboarding implies a plain Voicestack one. Every field actually filled in
  // gets its own labeled line below the question, same order as the form itself; a blank optional
  // field (locationName/timezone) just doesn't get a line, there's nothing to report.
  const defaultMessage = () => {
    const label = data.type === 'carestack' ? 'CSVS' : 'VS'
    const fieldsInOrder =
      data.type === 'carestack'
        ? [
            ['Account ID', data.accountId],
            ['Account Name', data.accountName],
            ['Account URL', data.accountUrl],
            ['Location Name', data.locationName],
            ['Time Zone', data.timezone],
          ]
        : [
            ['Account Name', data.accountName],
            ['Domain', data.domain],
            ['Time Zone', data.timezone],
            ['Location Name', data.locationName],
          ]
    const lines = fieldsInOrder
      .filter(([, value]) => value.trim())
      .map(([label2, value]) => `${label2}: ${value.trim()}`)
    return `<users/all> Can we Onboard a ${label} account?\n\n${lines.join('\n')}`
  }

  const openCompose = (e) => {
    e.preventDefault()
    if (!canSubmit || submitting) return
    setMessage(defaultMessage())
    setComposeOpen(true)
  }

  const confirmSend = async () => {
    setSubmitting(true)
    setError('')
    try {
      const payload =
        data.type === 'carestack'
          ? {
              type: 'carestack',
              accountId: data.accountId,
              accountName: data.accountName,
              accountUrl: data.accountUrl,
              locationName: data.locationName,
              timezone: data.timezone,
              message,
            }
          : {
              type: 'voicestack',
              accountName: data.accountName,
              domain: data.domain,
              locationName: data.locationName,
              timezone: data.timezone,
              message,
            }
      const res = await apiFetch(`${API_URL}/onboarding-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to submit onboarding request')
      showToast('Onboarding request submitted.')
      setComposeOpen(false)
      navigate('/onboarding-pipeline')
    } catch (err) {
      const errMessage = err.message || 'Failed to submit onboarding request'
      setError(errMessage)
      showToast(errMessage, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!data.type) {
    return (
      <div>
        <div className="entry-choice-row">
          <button type="button" className="entry-choice-card" onClick={() => update('type', 'carestack')}>
            <i className="ti ti-building-hospital"></i>
            <h3>CareStack Onboarding</h3>
            <p>A brand-new CareStack account that needs onboarding.</p>
          </button>
          <button type="button" className="entry-choice-card" onClick={() => update('type', 'voicestack')}>
            <i className="ti ti-building-store"></i>
            <h3>Voicestack Onboarding</h3>
            <p>A brand-new Voicestack account that needs onboarding.</p>
          </button>
        </div>
        <div className="nav-row">
          <button type="button" className="btn" onClick={onCancel}>
            <i className="ti ti-arrow-left"></i> Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={openCompose}>
      {data.type === 'carestack' ? (
        <>
          <div className="field">
            <label>
              Account ID <span className="req">*</span>
            </label>
            <input type="text" value={data.accountId} onChange={(e) => update('accountId', e.target.value)} />
          </div>
          <div className="field">
            <label>
              Account Name <span className="req">*</span>
            </label>
            <input type="text" value={data.accountName} onChange={(e) => update('accountName', e.target.value)} />
          </div>
          <div className="field">
            <label>
              Account URL <span className="req">*</span>
            </label>
            <input type="text" value={data.accountUrl} onChange={(e) => update('accountUrl', e.target.value)} />
          </div>
          <div className="field">
            <label>Location Name</label>
            <input type="text" value={data.locationName} onChange={(e) => update('locationName', e.target.value)} />
          </div>
          <div className="field">
            <label>Time Zone</label>
            <ComboBoxInput value={data.timezone} onChange={(value) => update('timezone', value)} options={TIMEZONES} placeholder="e.g. Eastern Standard Time" />
          </div>
        </>
      ) : (
        <>
          <div className="field">
            <label>
              Account Name <span className="req">*</span>
            </label>
            <input type="text" value={data.accountName} onChange={(e) => update('accountName', e.target.value)} />
          </div>
          <div className="field">
            <label>
              Domain <span className="req">*</span>
            </label>
            <input type="text" value={data.domain} onChange={(e) => update('domain', e.target.value)} />
          </div>
          <div className="field">
            <label>Time Zone</label>
            <ComboBoxInput value={data.timezone} onChange={(value) => update('timezone', value)} options={TIMEZONES} placeholder="e.g. Eastern Standard Time" />
          </div>
          <div className="field">
            <label>Location Name</label>
            <input type="text" value={data.locationName} onChange={(e) => update('locationName', e.target.value)} />
          </div>
        </>
      )}

      {error && (
        <div className="info-box error">
          <i className="ti ti-alert-circle"></i>
          {error}
        </div>
      )}

      <div className="nav-row">
        <button type="button" className="btn" onClick={() => update('type', '')} disabled={submitting}>
          <i className="ti ti-arrow-left"></i> Back
        </button>
        <button type="submit" className="btn btn-primary" disabled={!canSubmit || submitting}>
          Submit <i className="ti ti-arrow-right"></i>
        </button>
      </div>

      <MessageComposeModal
        open={composeOpen}
        title="Onboarding Request"
        subtitle="Posted to the POC space. Edit it if you want before sending."
        message={message}
        onMessageChange={setMessage}
        busy={submitting}
        onCancel={() => setComposeOpen(false)}
        onConfirm={confirmSend}
        confirmLabel={submitting ? 'Submitting…' : 'Submit'}
      />
    </form>
  )
}
