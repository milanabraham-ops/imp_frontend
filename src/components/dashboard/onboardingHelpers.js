import { normalize } from './pipelineHelpers'

export { normalize }

// The Onboarding Pipeline's own 4-stage board, a separate workflow from Submission's
// configurationStatus, no QA split, just one assignee working a request start to finish.
export const ONBOARDING_COLUMNS = [
  { key: 'NOT_STARTED', label: 'Not Started', tone: 'neutral', status: 'Not Started' },
  { key: 'IN_PROGRESS', label: 'In Progress', tone: 'warning', status: 'In Progress' },
  { key: 'ON_HOLD', label: 'On Hold', tone: 'danger', status: 'On Hold' },
  { key: 'COMPLETED', label: 'Completed', tone: 'success', status: 'Completed' },
]

export function columnForOnboarding(card) {
  const status = normalize(card.status)
  const match = ONBOARDING_COLUMNS.find((c) => normalize(c.status) === status)
  return match ? match.key : 'NOT_STARTED'
}
