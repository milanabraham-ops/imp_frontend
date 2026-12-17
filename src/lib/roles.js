export function roleHome() {
  return '/dashboard'
}

// Whoever isn't a plain POC can act as the implementation specialist on a submission.
export function canActAsSpecialist(user) {
  return user?.role !== 'poc'
}

// QA is done by a specialist (merged role, no separate dedicated QA account type), see
// submissionController's TRACKING_FIELDS_BY_ROLE for the backend side of this same merge.
export function canActAsQa(user) {
  return ['specialist', 'admin'].includes(user?.role)
}
