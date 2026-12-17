import { useRef, useState } from 'react'
import { API_URL } from '../../context/AuthContext'
import { apiFetch, getAccessToken } from '../../lib/apiFetch'
import { useToast } from '../../context/ToastContext'

// Deliberately on the wizard's first page (not buried down at Devices, Agents & Access), so the
// autofill it triggers (Hot Desking Users (Step 6), Business Hours/After-Hours/Additional
// (Step 3), SVM Users (Step 5), and the Devices/Agents tables themselves (Step 6, see
// PhoneInfoSheetSection)) is already in place by the time the reviewer reaches those later
// steps, instead of landing after they've already filled some of the same fields in by hand.
// Upload-only, never typed directly in from scratch: download the template (phone-info-sheet-
// template.xlsx, a three-tab workbook: Devices, Agents, Call Flow), fill it in, upload it back
// here. A .csv with the same tables stacked (blank line between) also still parses. Works both
// before this location has been submitted yet (parsed statelessly, staged like any other wizard
// field, see submissionController's parsePhoneSheet) and after (parsed AND saved in one step, via
// submissionId).
export default function PhoneSheetUploadButton({ submissionId, data, update }) {
  const { showToast } = useToast()
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const url = submissionId ? `${API_URL}/submissions/${submissionId}/phone-sheet/upload` : `${API_URL}/submissions/phone-sheet/parse`
      const res = await apiFetch(url, { method: 'POST', body: formData })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error || 'Failed to upload file')

      let newDevices
      let newAgents
      if (submissionId) {
        // Already-saved submission: the server parsed, saved, and folded hotDesking/callFlow/
        // afterHoursCondition/additionalCallFlow/svmUsers into the doc it returned. Applying it
        // wholesale keeps the wizard in sync with exactly what got saved, same "re-upload is a
        // fresh snapshot" rule the two tables themselves already follow.
        newDevices = body.phoneSheetDevices
        newAgents = body.phoneSheetAgents
        update(body)
      } else {
        newDevices = body.devices
        newAgents = body.agents
        const patch = { phoneSheetDevices: newDevices || [], phoneSheetAgents: newAgents || [] }
        if (body.hotDesking !== undefined) patch.hotDesking = body.hotDesking
        if (body.callFlow !== undefined) patch.callFlow = body.callFlow
        if (body.afterHoursCondition !== undefined) patch.afterHoursCondition = body.afterHoursCondition
        if (body.additionalCallFlow !== undefined) patch.additionalCallFlow = body.additionalCallFlow
        if (body.svmUsers !== undefined && data.ringGroups?.length) {
          patch.ringGroups = data.ringGroups.map((g, i) => (i === 0 ? { ...g, svmUsers: body.svmUsers } : g))
        }
        update(patch)
      }
      showToast(`Uploaded (${newDevices?.length || 0} device row(s), ${newAgents?.length || 0} agent row(s)).`)
    } catch (err) {
      showToast(err.message || 'Failed to upload file', 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="field">
      <label>Phone Info Sheet</label>
      <div className="dash-table-toolbar">
        <a className="btn-sm" href={`${API_URL}/phone-sheet-template?token=${encodeURIComponent(getAccessToken() || '')}`} download>
          <i className="ti ti-download"></i> Download Template
        </a>
        <button type="button" className="btn-sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
          <i className="ti ti-upload"></i> {uploading ? 'Uploading…' : 'Upload Phone Info Sheet'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          hidden
          onChange={(e) => {
            upload(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}
