import { useCallback, useEffect, useRef, useState } from 'react'
import { API_URL } from '../../context/AuthContext'
import { apiFetch, getAccessToken } from '../../lib/apiFetch'
import { isHttpUrl } from '../../lib/safeUrl'
import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { useEscapeClose } from '../../hooks/useEscapeClose'
import Sidebar from '../common/Sidebar'
import TopUserBar from '../common/TopUserBar'
import CustomScrollbar from '../common/CustomScrollbar'
import '../form/form.css'

// A big scrollable popup for a settings section that's really its own list (QA Checklist, PMS
// Integration Docs) rather than a couple of fields. Keeps those lists from pushing Save Settings
// down the page, you'd otherwise have to scroll past a long list just to reach it. Each section's
// own add/remove buttons already save instantly (see addChecklistItem etc. below); Done additionally
// flushes whatever's still sitting in the add-row (so pressing Done doesn't lose a typed-but-not-
// submitted item) and confirms with a toast, see onDone below.
function SettingsModule({ open, title, subtitle, onClose, onDone, children }) {
  useEscapeClose(open, onClose)
  if (!open) return null

  return (
    <div className="confirm-dialog-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="confirm-dialog detail-modal" role="dialog" aria-modal="true">
        <div className="detail-modal-header">
          <div>
            <h3 className="confirm-dialog-title">{title}</h3>
            {subtitle && <p className="detail-modal-sub">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" title="Close" aria-label="Close" onClick={onClose}>
            <i className="ti ti-x"></i>
          </button>
        </div>
        <div className="detail-modal-body">{children}</div>
        <div className="confirm-dialog-actions">
          <button type="button" className="btn btn-primary" onClick={onDone || onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

const BLANK = {
  gchatQaWebhookUrl: '',
  gchatPocWebhookUrl: '',
  gchatBetaWebhookUrl: '',
  googleDriveFolderId: '',
  auditLogRetentionDays: 30,
  googleSheetsUrl: '',
  googleDriveBetaFolderId: '',
  googleSheetsBetaSpreadsheetId: '',
  googleSheetsBetaUrl: '',
  phoneSheetTemplateFilename: '',
  hasCustomPhoneSheetTemplate: false,
}

export default function AdminSettings() {
  const { theme } = useTheme()
  const { showToast } = useToast()
  const [form, setForm] = useState(BLANK)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [checklistItems, setChecklistItems] = useState([])
  const [checklistError, setChecklistError] = useState('')
  const [newChecklistItem, setNewChecklistItem] = useState('')
  const [checklistBusy, setChecklistBusy] = useState(false)

  const [pmsDocs, setPmsDocs] = useState([])
  const [pmsDocsError, setPmsDocsError] = useState('')
  const [newPmsDocName, setNewPmsDocName] = useState('')
  const [newPmsDocUrl, setNewPmsDocUrl] = useState('')
  const [pmsDocsBusy, setPmsDocsBusy] = useState(false)
  // Keyed by PMS name, only populated once someone actually starts typing in that row's URL
  // field, so a freshly-loaded list reads straight off `pmsDocs` until then. Lets a doc added
  // name-only (no guide written yet) have its URL attached later, in place, instead of needing to
  // remove and re-add the entry.
  const [pmsDocUrlDrafts, setPmsDocUrlDrafts] = useState({})

  const [checklistModalOpen, setChecklistModalOpen] = useState(false)
  const [pmsDocsModalOpen, setPmsDocsModalOpen] = useState(false)

  const [templateUploading, setTemplateUploading] = useState(false)
  const templateFileInputRef = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiFetch(`${API_URL}/admin/settings`)
      if (!res.ok) throw new Error('Failed to load settings')
      const body = await res.json()
      setForm((f) => ({ ...f, ...body }))
    } catch (err) {
      setError(err.message || 'Failed to load settings')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadChecklist = useCallback(async () => {
    try {
      const res = await apiFetch(`${API_URL}/qa-checklist-items`)
      if (!res.ok) throw new Error('Failed to load QA checklist')
      const body = await res.json()
      setChecklistItems(Array.isArray(body.baseItems) ? body.baseItems : [])
      setChecklistError('')
    } catch (err) {
      setChecklistError(err.message || 'Failed to load QA checklist')
    }
  }, [])

  const loadPmsDocs = useCallback(async () => {
    try {
      const res = await apiFetch(`${API_URL}/pms-docs`)
      if (!res.ok) throw new Error('Failed to load PMS integration docs')
      const body = await res.json()
      setPmsDocs(Array.isArray(body.docs) ? body.docs : [])
      setPmsDocsError('')
    } catch (err) {
      setPmsDocsError(err.message || 'Failed to load PMS integration docs')
    }
  }, [])

  useEffect(() => {
    load()
    loadChecklist()
    loadPmsDocs()
  }, [load, loadChecklist, loadPmsDocs])

  const addChecklistItem = async (e) => {
    e.preventDefault()
    const name = newChecklistItem.trim()
    if (!name) return
    setChecklistBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/qa-checklist-items/base-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: name }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to add item')
      setChecklistItems(Array.isArray(body.baseItems) ? body.baseItems : [])
      setNewChecklistItem('')
      showToast('Checklist item added.')
    } catch (err) {
      showToast(err.message || 'Failed to add item', 'error')
    } finally {
      setChecklistBusy(false)
    }
  }

  const removeChecklistItem = async (name) => {
    setChecklistBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/qa-checklist-items/base-items`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item: name }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to remove item')
      setChecklistItems(Array.isArray(body.baseItems) ? body.baseItems : [])
      showToast('Checklist item removed.')
    } catch (err) {
      showToast(err.message || 'Failed to remove item', 'error')
    } finally {
      setChecklistBusy(false)
    }
  }

  // `url` is optional here on purpose. The doc often isn't written yet when the integration
  // itself needs to exist as a dropdown option, so just the name is enough to register it. It can
  // be attached later via savePmsDocUrl below, without re-adding the entry.
  const addPmsDoc = async (e) => {
    e.preventDefault()
    const name = newPmsDocName.trim()
    const url = newPmsDocUrl.trim()
    if (!name) return
    setPmsDocsBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/pms-docs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, url }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to add PMS')
      setPmsDocs(Array.isArray(body.docs) ? body.docs : [])
      setNewPmsDocName('')
      setNewPmsDocUrl('')
      showToast('PMS integration added.')
    } catch (err) {
      showToast(err.message || 'Failed to add PMS', 'error')
    } finally {
      setPmsDocsBusy(false)
    }
  }

  // Re-upserts the same name with whatever's currently in that row's draft field, attaching a
  // doc link to a PMS that was added name-only, or swapping a stale one, without touching anything
  // else about the entry.
  const savePmsDocUrl = async (doc) => {
    const url = (pmsDocUrlDrafts[doc.name] ?? doc.url).trim()
    setPmsDocsBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/pms-docs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: doc.name, url }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save doc link')
      setPmsDocs(Array.isArray(body.docs) ? body.docs : [])
      setPmsDocUrlDrafts((d) => {
        const next = { ...d }
        delete next[doc.name]
        return next
      })
      showToast('Doc link saved.')
    } catch (err) {
      showToast(err.message || 'Failed to save doc link', 'error')
    } finally {
      setPmsDocsBusy(false)
    }
  }

  const removePmsDoc = async (name) => {
    setPmsDocsBusy(true)
    try {
      const res = await apiFetch(`${API_URL}/pms-docs`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to remove doc link')
      setPmsDocs(Array.isArray(body.docs) ? body.docs : [])
      setPmsDocUrlDrafts((d) => {
        const next = { ...d }
        delete next[name]
        return next
      })
      showToast('PMS integration removed.')
    } catch (err) {
      showToast(err.message || 'Failed to remove doc link', 'error')
    } finally {
      setPmsDocsBusy(false)
    }
  }

  // Done flushes whatever's still typed into the add-row rather than silently dropping it when
  // the modal closes, and always confirms with a toast, even when there was nothing pending, so
  // closing the modal always gives some feedback.
  const doneChecklist = async () => {
    if (newChecklistItem.trim()) {
      await addChecklistItem({ preventDefault: () => {} })
    } else {
      showToast('QA Checklist saved.')
    }
    setChecklistModalOpen(false)
  }

  const donePmsDocs = async () => {
    if (newPmsDocName.trim()) {
      await addPmsDoc({ preventDefault: () => {} })
    } else {
      showToast('PMS Integration Docs saved.')
    }
    setPmsDocsModalOpen(false)
  }

  // Replaces the Devices/Agents/Call Flow workbook offered on the wizard's first page (see
  // PhoneSheetUploadButton). Its own dedicated upload endpoint, not part of the Save Settings
  // form below, same reasoning as the QA Checklist/PMS Docs modals: a file swap takes effect
  // immediately rather than waiting on an unrelated save.
  const uploadTemplate = async (file) => {
    if (!file) return
    setTemplateUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await apiFetch(`${API_URL}/phone-sheet-template`, { method: 'POST', body: formData })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to upload template')
      setForm((f) => ({ ...f, phoneSheetTemplateFilename: body.filename, hasCustomPhoneSheetTemplate: true }))
      showToast('Template uploaded.')
    } catch (err) {
      showToast(err.message || 'Failed to upload template', 'error')
    } finally {
      setTemplateUploading(false)
    }
  }

  const removeTemplate = async () => {
    setTemplateUploading(true)
    try {
      const res = await apiFetch(`${API_URL}/phone-sheet-template`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to revert to the default template')
      setForm((f) => ({ ...f, phoneSheetTemplateFilename: '', hasCustomPhoneSheetTemplate: false }))
      showToast('Reverted to the default template.')
    } catch (err) {
      showToast(err.message || 'Failed to revert to the default template', 'error')
    } finally {
      setTemplateUploading(false)
    }
  }

  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await apiFetch(`${API_URL}/admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to save settings')
      setForm((f) => ({ ...f, ...body }))
      showToast('Settings saved.')
    } catch (err) {
      const message = err.message || 'Failed to save settings'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="voicestack-form dash-shell" data-theme={theme}>
        <Sidebar />
        <main className="dash-main">
          <div className="dash-empty">Loading…</div>
        </main>
      </div>
    )
  }

  return (
    <div className="voicestack-form dash-shell" data-theme={theme}>
      <Sidebar />

      <main className="dash-main">
        <CustomScrollbar vertical className="dash-main-scroll">
          <TopUserBar />
          <div className="dash-main-header">
            <div>
              <h1>Settings</h1>
              <p>Google Chat notifications and Drive storage. Changes apply immediately, no restart needed.</p>
            </div>
          </div>

          {error && (
            <div className="info-box error">
              <i className="ti ti-alert-circle"></i>
              {error}
              <button type="button" className="btn-sm" style={{ marginLeft: 'auto' }} onClick={() => load()}>
                <i className="ti ti-refresh"></i> Retry
              </button>
            </div>
          )}

          <form onSubmit={save}>
            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>Google Chat</h2>
                <p>
                  Incoming webhook URLs. In the target space: space name (top-left) → Apps &amp; integrations → Webhooks → Add
                  webhook.
                </p>
              </div>
              <div className="field tight">
                <label>Specialist Space</label>
                <input
                  type="text"
                  className="inline-edit-input"
                  placeholder="https://chat.googleapis.com/v1/spaces/..."
                  value={form.gchatQaWebhookUrl}
                  onChange={(e) => update('gchatQaWebhookUrl', e.target.value)}
                />
              </div>
              <div className="field">
                <label>POC Space</label>
                <input
                  type="text"
                  className="inline-edit-input"
                  placeholder="https://chat.googleapis.com/v1/spaces/..."
                  value={form.gchatPocWebhookUrl}
                  onChange={(e) => update('gchatPocWebhookUrl', e.target.value)}
                />
              </div>
            </div>

            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>Google Drive</h2>
                <p>
                  The Shared Drive uploaded audio and profile photos are stored in. Find its id in the Drive URL
                  (drive.google.com/drive/folders/<strong>this-part</strong>), after sharing it with the service account
                  (Editor access). Changing this takes effect on the very next upload, no restart needed.
                </p>
              </div>
              <div className="field tight">
                <label>Drive folder (Shared Drive) id</label>
                <input
                  type="text"
                  className="inline-edit-input"
                  placeholder="e.g. 0AO8px7bKarwcUk9PVA"
                  value={form.googleDriveFolderId}
                  onChange={(e) => update('googleDriveFolderId', e.target.value)}
                />
              </div>
            </div>

            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>Backup Sheet</h2>
                <p>The Google Sheet every submission/group syncs to, kept as a backup outside the app.</p>
              </div>
              {form.googleSheetsUrl ? (
                <a href={form.googleSheetsUrl} target="_blank" rel="noopener noreferrer" className="btn-sm">
                  <i className="ti ti-external-link"></i> Open Backup Sheet
                </a>
              ) : (
                <div className="hint">Not configured. Set GOOGLE_SHEETS_SPREADSHEET_ID on the backend to enable this link.</div>
              )}
            </div>

            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>Phone Info Sheet Template</h2>
                <p>
                  The Devices/Agents/Call Flow workbook offered on the wizard's first page. Replace it here when the sheet's
                  structure changes, no redeploy needed; everyone downloads whatever's current the moment it's uploaded.
                </p>
              </div>
              <div className="hint" style={{ marginBottom: 8 }}>
                {form.hasCustomPhoneSheetTemplate ? `Using a custom template: ${form.phoneSheetTemplateFilename}` : 'Using the built-in default template.'}
              </div>
              <div className="dash-table-toolbar">
                <a className="btn-sm" href={`${API_URL}/phone-sheet-template?token=${encodeURIComponent(getAccessToken() || '')}`} download>
                  <i className="ti ti-download"></i> Download Current
                </a>
                <button type="button" className="btn-sm" disabled={templateUploading} onClick={() => templateFileInputRef.current?.click()}>
                  <i className="ti ti-upload"></i> {templateUploading ? 'Uploading…' : 'Upload New Template'}
                </button>
                {form.hasCustomPhoneSheetTemplate && (
                  <button type="button" className="btn-sm danger" disabled={templateUploading} onClick={removeTemplate}>
                    <i className="ti ti-arrow-back-up"></i> Revert to Default
                  </button>
                )}
                <input
                  ref={templateFileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  hidden
                  onChange={(e) => {
                    uploadTemplate(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </div>
            </div>

            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>Beta</h2>
                <p>
                  Where Beta-mode submissions/groups go instead of the real Chat spaces, Drive folder, and backup Sheet, so
                  testing never touches real client data or pings real team spaces. Create a separate Chat space, Drive
                  folder, and Google Sheet (share the latter two with the service account, Editor access), and paste them
                  below.
                </p>
              </div>
              <div className="field tight">
                <label>Beta Space</label>
                <input
                  type="text"
                  className="inline-edit-input"
                  placeholder="https://chat.googleapis.com/v1/spaces/..."
                  value={form.gchatBetaWebhookUrl}
                  onChange={(e) => update('gchatBetaWebhookUrl', e.target.value)}
                />
              </div>
              <div className="field tight">
                <label>Beta Drive folder (Shared Drive) id</label>
                <input
                  type="text"
                  className="inline-edit-input"
                  placeholder="e.g. 0AO8px7bKarwcUk9PVA"
                  value={form.googleDriveBetaFolderId}
                  onChange={(e) => update('googleDriveBetaFolderId', e.target.value)}
                />
              </div>
              <div className="field tight">
                <label>Beta Sheet id</label>
                <input
                  type="text"
                  className="inline-edit-input"
                  placeholder="From the sheet's URL: docs.google.com/spreadsheets/d/<this-part>/edit"
                  value={form.googleSheetsBetaSpreadsheetId}
                  onChange={(e) => update('googleSheetsBetaSpreadsheetId', e.target.value)}
                />
              </div>
              {form.googleSheetsBetaUrl && (
                <a href={form.googleSheetsBetaUrl} target="_blank" rel="noopener noreferrer" className="btn-sm">
                  <i className="ti ti-external-link"></i> Open Beta Sheet
                </a>
              )}
            </div>

            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>Activity Log</h2>
                <p>
                  How long detailed audit-log entries (take-overs, status changes, edits, comments, etc.) are kept before
                  being cleared out automatically. Who submitted/reviewed each location, its status, and who last touched
                  it are kept permanently regardless. Shortening this only trims the detailed trail.
                </p>
              </div>
              <div className="field tight">
                <label>Retention (days)</label>
                <input
                  type="number"
                  min="1"
                  max="3650"
                  className="inline-edit-input"
                  style={{ maxWidth: 120 }}
                  value={form.auditLogRetentionDays}
                  onChange={(e) => update('auditLogRetentionDays', e.target.value)}
                />
              </div>
            </div>

            <div className="settings-panel">
              <div className="settings-panel-header">
                <h2>More Settings</h2>
                <p>These manage their own lists and save each change instantly, open one to make changes.</p>
              </div>
              <div className="entry-choice-row">
                <button type="button" className="entry-choice-card" onClick={() => setChecklistModalOpen(true)}>
                  <i className="ti ti-list-check"></i>
                  <h3>QA Checklist</h3>
                  <p>
                    {checklistItems.length} base checklist item{checklistItems.length === 1 ? '' : 's'}
                  </p>
                </button>
                <button type="button" className="entry-choice-card" onClick={() => setPmsDocsModalOpen(true)}>
                  <i className="ti ti-file-text"></i>
                  <h3>PMS Integration Docs</h3>
                  <p>
                    {pmsDocs.length} integration{pmsDocs.length === 1 ? '' : 's'} on file
                  </p>
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', marginBottom: '1.75rem' }} disabled={saving}>
              {saving ? 'Saving…' : 'Save Settings'}
            </button>
          </form>

          <SettingsModule
            open={checklistModalOpen}
            onClose={() => setChecklistModalOpen(false)}
            onDone={doneChecklist}
            title="QA Checklist"
            subtitle="The shared base checklist every QA agent reviews against, on top of whatever personal items each agent adds for themselves."
          >
            {checklistError && (
              <div className="info-box error">
                <i className="ti ti-alert-circle"></i>
                {checklistError}
                <button type="button" className="btn-sm" style={{ marginLeft: 'auto' }} onClick={() => loadChecklist()}>
                  <i className="ti ti-refresh"></i> Retry
                </button>
              </div>
            )}

            {checklistItems.map((item) => (
              <div className="qa-checklist-row" key={item}>
                <span className="qa-checklist-item-name">{item}</span>
                <button
                  type="button"
                  className="btn-sm danger"
                  disabled={checklistBusy}
                  onClick={() => removeChecklistItem(item)}
                  title="Remove this base checklist item"
                  aria-label={`Remove ${item} from the base checklist`}
                >
                  <i className="ti ti-trash"></i>
                </button>
              </div>
            ))}

            <div className="qa-checklist-add-row">
              <input
                type="text"
                className="inline-edit-input"
                placeholder="Add a base checklist item…"
                value={newChecklistItem}
                disabled={checklistBusy}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addChecklistItem(e)
                }}
              />
              <button type="button" className="btn-sm" disabled={checklistBusy || !newChecklistItem.trim()} onClick={addChecklistItem}>
                <i className="ti ti-plus"></i> Add Item
              </button>
            </div>
          </SettingsModule>

          <SettingsModule
            open={pmsDocsModalOpen}
            onClose={() => setPmsDocsModalOpen(false)}
            onDone={donePmsDocs}
            title="PMS Integration Docs"
            subtitle="Every PMS an admin adds here shows up as a pickable option on the form's PMS dropdown. A guide link is optional, add the PMS by name alone if its doc isn't written yet, and attach the link later once it is. When picked, a POC sees a link to this guide instead of typing credentials straight into the submission."
          >
            {pmsDocsError && (
              <div className="info-box error">
                <i className="ti ti-alert-circle"></i>
                {pmsDocsError}
                <button type="button" className="btn-sm" style={{ marginLeft: 'auto' }} onClick={() => loadPmsDocs()}>
                  <i className="ti ti-refresh"></i> Retry
                </button>
              </div>
            )}

            {pmsDocs.map((doc) => {
              const draft = pmsDocUrlDrafts[doc.name] ?? doc.url
              const changed = draft.trim() !== (doc.url || '')
              return (
                <div className="qa-checklist-row" key={doc.name}>
                  <span className="qa-checklist-item-name">{doc.name}</span>
                  <input
                    type="url"
                    className="inline-edit-input"
                    placeholder="https://… guide link (none yet)"
                    value={draft}
                    disabled={pmsDocsBusy}
                    onChange={(e) => setPmsDocUrlDrafts((d) => ({ ...d, [doc.name]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && changed) savePmsDocUrl(doc)
                    }}
                  />
                  {changed && (
                    <button
                      type="button"
                      className="btn-sm"
                      disabled={pmsDocsBusy}
                      onClick={() => savePmsDocUrl(doc)}
                      title="Save this doc link"
                      aria-label={`Save the doc link for ${doc.name}`}
                    >
                      <i className="ti ti-device-floppy"></i> Save
                    </button>
                  )}
                  {doc.url && !changed && isHttpUrl(doc.url) && (
                    <a href={doc.url} target="_blank" rel="noopener noreferrer" className="btn-sm">
                      <i className="ti ti-external-link"></i> View
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn-sm danger"
                    disabled={pmsDocsBusy}
                    onClick={() => removePmsDoc(doc.name)}
                    title="Remove this PMS integration"
                    aria-label={`Remove the ${doc.name} integration`}
                  >
                    <i className="ti ti-trash"></i>
                  </button>
                </div>
              )
            })}

            <div className="qa-checklist-add-row">
              <input
                type="text"
                className="inline-edit-input"
                placeholder="PMS name (e.g. CareStack)…"
                value={newPmsDocName}
                disabled={pmsDocsBusy}
                onChange={(e) => setNewPmsDocName(e.target.value)}
              />
              <input
                type="url"
                className="inline-edit-input"
                placeholder="https://… guide link (optional, can add later)"
                value={newPmsDocUrl}
                disabled={pmsDocsBusy}
                onChange={(e) => setNewPmsDocUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addPmsDoc(e)
                }}
              />
              <button type="button" className="btn-sm" disabled={pmsDocsBusy || !newPmsDocName.trim()} onClick={addPmsDoc}>
                <i className="ti ti-plus"></i> Add
              </button>
            </div>
          </SettingsModule>
        </CustomScrollbar>
      </main>
    </div>
  )
}
