import { isMine } from '../../lib/isMine'
import { reassignOptions } from '../../lib/reassignOptions'
import SelectInput from '../common/SelectInput'
import './pipelineBoard.css'

// Unlike IntegrationCard's reassign dropdown (gated to only the current holder), admin can
// reassign any request here too, matching onboardingRequestController.update's own admin bypass,
// the user specifically wanted admin/specialist to be able to manage the whole board, not just
// their own pickups.
export default function OnboardingCard({
  card: r,
  columnKey,
  tone,
  draggable = false,
  dragging = false,
  onDragStart,
  onDragEnd,
  savingId,
  user,
  agentNames,
  canAct,
  onTakeOver,
  onReassign,
}) {
  const isComplete = columnKey === 'COMPLETED'
  const isUnclaimed = !isComplete && !r.assignedTo
  const canReassign = isMine(r.assignedTo, user?.name) || user?.role === 'admin'
  const typeLabel = r.type === 'carestack' ? 'CareStack' : 'Voicestack'

  return (
    <div
      className={`kanban-card tone-${tone}${dragging ? ' dragging' : ''}${draggable ? ' draggable' : ' locked'}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="kanban-card-header">
        <div className="kanban-card-title">
          <span className="kanban-card-title-text">{r.accountName || 'Untitled account'}</span>
        </div>
        {draggable && <i className="ti ti-grip-vertical kanban-card-grip" title="Drag to move"></i>}
      </div>

      {isUnclaimed && (
        <div className="kanban-card-badges">
          <span className="unclaimed-badge" title="Nobody has taken this over yet">
            <i className="ti ti-alert-triangle"></i> Unclaimed
          </span>
        </div>
      )}

      <div className="kanban-card-subtitle">
        <i className="ti ti-map-pin"></i> {r.locationName || 'No location given'}
        <span className="kanban-card-market">{typeLabel}</span>
      </div>

      <div className="kanban-card-divider" />

      <div className="kanban-card-row">
        <span className="kanban-card-row-label">
          <i className="ti ti-user"></i> Raised by
        </span>
        <div className="kanban-card-row-value">
          <span className="review-value">{r.poc || 'Unknown'}</span>
        </div>
      </div>

      <div className="kanban-card-row">
        <span className="kanban-card-row-label">
          <i className="ti ti-user-circle"></i> Onboarding Agent
        </span>
        <div className="kanban-card-row-value">
          {!r.assignedTo ? (
            canAct && (
              <button type="button" className="btn-sm ghost" disabled={savingId === r._id} onClick={onTakeOver}>
                <i className="ti ti-hand-stop"></i> Take Over
              </button>
            )
          ) : canReassign ? (
            <SelectInput
              className="inline-edit-select"
              value={r.assignedTo}
              disabled={savingId === r._id || isComplete}
              onChange={onReassign}
              options={reassignOptions(agentNames, r.assignedTo)}
            />
          ) : (
            <span className="review-value">{r.assignedTo}</span>
          )}
        </div>
      </div>
    </div>
  )
}
