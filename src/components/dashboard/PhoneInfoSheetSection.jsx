const emptyDevice = () => ({
  deviceMake: '',
  deviceModel: '',
  mac: '',
  serial: '',
  ipuiCode: '',
  assignment: '',
  extension: '',
  hotDesking: false,
})

const emptyAgent = () => ({
  name: '',
  email: '',
  isAdminUser: false,
  extension: '',
  hotDeskingUser: false,
  faxAccess: false,
  ringGroup: '',
  svm: false,
})

// The Devices/Agents tables themselves. Normal editable starting point, not read-only, whether
// their rows came from the phone sheet upload (see PhoneSheetUploadButton, on the wizard's first
// page) or were typed in here by hand.
export default function PhoneInfoSheetSection({ data, update }) {
  const devices = data.phoneSheetDevices || []
  const agents = data.phoneSheetAgents || []

  const updateDevice = (idx, field, value) => {
    update('phoneSheetDevices', devices.map((d, i) => (i === idx ? { ...d, [field]: value } : d)))
  }
  const updateAgent = (idx, field, value) => {
    update('phoneSheetAgents', agents.map((a, i) => (i === idx ? { ...a, [field]: value } : a)))
  }
  const addDevice = () => update('phoneSheetDevices', [...devices, emptyDevice()])
  const removeDevice = (idx) => update('phoneSheetDevices', devices.filter((_, i) => i !== idx))
  const addAgent = () => update('phoneSheetAgents', [...agents, emptyAgent()])
  const removeAgent = (idx) => update('phoneSheetAgents', agents.filter((_, i) => i !== idx))

  return (
    <div style={{ marginBottom: 20 }}>
      <div className="dash-table-scroll" style={{ marginBottom: 10 }}>
        <table className="dash-table phone-sheet-table">
          <thead>
            <tr>
              <th>Make</th>
              <th>Model</th>
              <th>MAC</th>
              <th>Serial</th>
              <th>IPUI</th>
              <th>Assignment</th>
              <th>Extension</th>
              <th>Hot Desking</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <tr key={d._id || idx}>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.deviceMake} onChange={(e) => updateDevice(idx, 'deviceMake', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.deviceModel} onChange={(e) => updateDevice(idx, 'deviceModel', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.mac} onChange={(e) => updateDevice(idx, 'mac', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.serial} onChange={(e) => updateDevice(idx, 'serial', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.ipuiCode} onChange={(e) => updateDevice(idx, 'ipuiCode', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.assignment} onChange={(e) => updateDevice(idx, 'assignment', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={d.extension} onChange={(e) => updateDevice(idx, 'extension', e.target.value)} />
                </td>
                <td>
                  <input type="checkbox" checked={Boolean(d.hotDesking)} onChange={(e) => updateDevice(idx, 'hotDesking', e.target.checked)} />
                </td>
                <td>
                  <button type="button" className="btn-sm danger" onClick={() => removeDevice(idx)} title="Remove this device" aria-label="Remove this device">
                    <i className="ti ti-trash"></i>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn-sm" onClick={addDevice}>
        <i className="ti ti-plus"></i> Add Device
      </button>

      <div className="divider"></div>

      <div className="dash-table-scroll" style={{ marginBottom: 10 }}>
        <table className="dash-table phone-sheet-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Admin User</th>
              <th>Extension</th>
              <th>Hot Desking User</th>
              <th>Fax Access</th>
              <th>Ring Group</th>
              <th>SVM</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <tr key={a._id || idx}>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={a.name} onChange={(e) => updateAgent(idx, 'name', e.target.value)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={a.email} onChange={(e) => updateAgent(idx, 'email', e.target.value)} />
                </td>
                <td>
                  <input type="checkbox" checked={Boolean(a.isAdminUser)} onChange={(e) => updateAgent(idx, 'isAdminUser', e.target.checked)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={a.extension} onChange={(e) => updateAgent(idx, 'extension', e.target.value)} />
                </td>
                <td>
                  <input type="checkbox" checked={Boolean(a.hotDeskingUser)} onChange={(e) => updateAgent(idx, 'hotDeskingUser', e.target.checked)} />
                </td>
                <td>
                  <input type="checkbox" checked={Boolean(a.faxAccess)} onChange={(e) => updateAgent(idx, 'faxAccess', e.target.checked)} />
                </td>
                <td>
                  <input className="inline-edit-input phone-sheet-cell" value={a.ringGroup} onChange={(e) => updateAgent(idx, 'ringGroup', e.target.value)} />
                </td>
                <td>
                  <input type="checkbox" checked={Boolean(a.svm)} onChange={(e) => updateAgent(idx, 'svm', e.target.checked)} />
                </td>
                <td>
                  <button type="button" className="btn-sm danger" onClick={() => removeAgent(idx)} title="Remove this agent" aria-label="Remove this agent">
                    <i className="ti ti-trash"></i>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn-sm" onClick={addAgent}>
        <i className="ti ti-plus"></i> Add Agent
      </button>
    </div>
  )
}
