// Client-side mirror of backend/src/controllers/statsController.js's range semantics, so a board
// filtering its already-loaded list by date agrees with what StatsOverview would show for the same
// range: week/month/quarter/year are rolling N days back from now (not calendar-aligned), and a
// custom start/end is inclusive of the whole end day, not midnight at its start.
const RANGE_DAYS = { week: 7, month: 30, quarter: 90, year: 365 }

function rangeStart(range) {
  const days = RANGE_DAYS[range]
  if (!days) return null
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d
}

function parseCustomRange(startDate, endDate) {
  if (!startDate || !endDate) return null
  const start = new Date(startDate)
  if (Number.isNaN(start.getTime())) return null
  const end = new Date(endDate)
  if (Number.isNaN(end.getTime())) return null
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

// `range` is 'all' | 'week' | 'month' | 'quarter' | 'year' | 'custom'. Returns a predicate over a
// date-like value (Date, ISO string, or anything `new Date()` accepts); 'all', or a half-filled
// custom range, matches everything rather than silently filtering down to nothing.
export function makeDateRangeFilter({ range, startDate, endDate }) {
  if (range === 'custom') {
    const custom = parseCustomRange(startDate, endDate)
    if (!custom) return () => true
    return (value) => {
      const d = new Date(value)
      return !Number.isNaN(d.getTime()) && d >= custom.start && d <= custom.end
    }
  }
  const start = rangeStart(range)
  if (!start) return () => true
  return (value) => {
    const d = new Date(value)
    return !Number.isNaN(d.getTime()) && d >= start
  }
}
