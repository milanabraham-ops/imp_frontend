import { useCallback, useMemo, useState } from 'react'
import { useAuth, API_URL } from '../../context/AuthContext'
import { apiFetch } from '../../lib/apiFetch'
import { usePolling } from '../../hooks/usePolling'
import { useTheme } from '../../context/ThemeContext'
import Sidebar from '../common/Sidebar'
import TopUserBar from '../common/TopUserBar'
import CustomScrollbar from '../common/CustomScrollbar'
import OnboardingCard from './OnboardingCard'
import KanbanColumns from './KanbanColumns'
import TimeRangeFilter from '../charts/TimeRangeFilter'
import { useOnboardingActions } from './useOnboardingActions'
import { ONBOARDING_COLUMNS, columnForOnboarding } from './onboardingHelpers'
import { makeDateRangeFilter } from '../../lib/dateRange'
import '../form/form.css'
import './pipelineBoard.css'

// A POC's own CareStack/Voicestack onboarding requests (see OnboardingRequestForm), tracked
// through to completion here, a separate workflow from Submission/Integration, no setup data,
// just who raised it and who's onboarding it. A POC only ever sees their own requests (same
// scoping the backend already enforces on GET /onboarding-requests); specialist/admin see every
// request, they're the ones working the board.
export default function OnboardingPipeline() {
  const { user } = useAuth()
  const { theme } = useTheme()

  const [requests, setRequests] = useState([])
  const [agentNames, setAgentNames] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [range, setRange] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [draggingId, setDraggingId] = useState(null)

  const handleRangeChange = (next) => {
    setRange(next.range)
    if (next.range === 'custom') {
      setCustomStart(next.startDate || '')
      setCustomEnd(next.endDate || '')
    }
  }

  const canAct = user?.role !== 'poc'

  const scopeQuery = user?.betaMode ? '?scope=beta' : ''

  const load = useCallback(async (isBackgroundRefresh) => {
    if (!isBackgroundRefresh) setLoading(true)
    try {
      const [reqRes, agentsRes] = await Promise.all([
        apiFetch(`${API_URL}/onboarding-requests${scopeQuery}`),
        apiFetch(`${API_URL}/agents`),
      ])
      if (!reqRes.ok) throw new Error('Failed to load onboarding requests')
      const reqBody = await reqRes.json()
      const agentsBody = agentsRes.ok ? await agentsRes.json() : []
      setRequests(Array.isArray(reqBody) ? reqBody : [])
      if (Array.isArray(agentsBody)) setAgentNames(agentsBody.map((a) => a.name))
      setError('')
    } catch (err) {
      setError(err.message || 'Failed to load onboarding requests')
    } finally {
      setLoading(false)
    }
  }, [scopeQuery])

  usePolling(load, 5000, [load])

  const actions = useOnboardingActions({ requests, setRequests, user })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const inRange = makeDateRangeFilter({ range, startDate: customStart, endDate: customEnd })
    return requests
      .filter((r) => inRange(r.createdAt))
      .filter((r) => !q || [r.accountName, r.locationName, r.poc, r.assignedTo].some((v) => (v || '').toLowerCase().includes(q)))
  }, [requests, search, range, customStart, customEnd])

  const onDragStart = (e, card) => {
    if (!canAct || !actions.canDragOnboarding(card)) {
      e.preventDefault()
      return
    }
    setDraggingId(card._id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', card._id)
  }

  const onDragEnd = () => setDraggingId(null)

  const onColumnDrop = (columnKey) => {
    const card = requests.find((r) => r._id === draggingId)
    setDraggingId(null)
    if (card) actions.handleDrop(card, columnKey)
  }

  return (
    <div className="voicestack-form dash-shell" data-theme={theme}>
      <Sidebar />

      <main className="dash-main">
        <CustomScrollbar vertical className="dash-main-scroll">
          <TopUserBar />
          <div className="dash-main-header">
            <div>
              <h1>Onboarding Pipeline</h1>
              <p>CareStack and Voicestack account onboarding requests, from raised to completed.</p>
            </div>
          </div>

          {error && (
            <div className="info-box error">
              <i className="ti ti-alert-circle"></i>
              {error}
              <button type="button" className="btn-sm" style={{ marginLeft: 'auto' }} onClick={() => load(false)}>
                <i className="ti ti-refresh"></i> Retry
              </button>
            </div>
          )}

          <div className="dash-table-toolbar" style={{ marginBottom: 12 }}>
            <div className="dash-search">
              <i className="ti ti-search"></i>
              <input type="text" placeholder="Search by account, location, POC, agent…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <TimeRangeFilter value={range} customStart={customStart} customEnd={customEnd} onChange={handleRangeChange} />
            <div className="dash-count-label">
              {filtered.length} of {requests.length} request{requests.length === 1 ? '' : 's'}
            </div>
          </div>

          {loading ? (
            <div className="dash-empty">Loading…</div>
          ) : requests.length === 0 ? (
            <div className="dash-empty">
              <i className="ti ti-building-community" style={{ fontSize: 28 }}></i>
              <p>No onboarding requests yet.</p>
            </div>
          ) : (
            <KanbanColumns
              cards={filtered}
              columns={ONBOARDING_COLUMNS}
              columnFor={columnForOnboarding}
              onDrop={onColumnDrop}
              renderCard={(card, col) => (
                <OnboardingCard
                  key={card._id}
                  card={card}
                  columnKey={col.key}
                  tone={col.tone}
                  draggable={canAct && actions.canDragOnboarding(card)}
                  dragging={draggingId === card._id}
                  onDragStart={(e) => onDragStart(e, card)}
                  onDragEnd={onDragEnd}
                  savingId={actions.savingId}
                  user={user}
                  agentNames={agentNames}
                  canAct={canAct}
                  onTakeOver={() => actions.takeOver(card)}
                  onReassign={(v) => actions.reassign(card, v)}
                />
              )}
            />
          )}
        </CustomScrollbar>
      </main>
    </div>
  )
}
