import { addDays, getMonday, toISODate } from '../../planner/utils/weekUtils'

export const WEEK_OPTIONS = [
  { value: 1, label: 'Esta semana' },
  { value: 2, label: 'Esta y la próxima' },
  { value: 3, label: 'Tres semanas' },
]

// De hoy al domingo de la semana número "weeks", contando la actual como la primera
export function suggestionRange(weeks, now = new Date()) {
  const sunday = addDays(getMonday(now), 7 * weeks - 1)
  return { from: toISODate(now), to: toISODate(sunday), weeks }
}