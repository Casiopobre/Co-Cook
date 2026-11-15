const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER']

const MEAL_TYPE_LABELS = {
  BREAKFAST: 'Desayuno',
  LUNCH: 'Comida',
  SNACK: 'Merienda',
  DINNER: 'Cena',
}

const DAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

// Devuelve el lunes (a las 00:00) de la semana que contiene "date"
function getMonday(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  return d
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

// Fecha local en formato "2026-11-09" (toISOString usa UTC y de madrugada daría el día anterior)
function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getWeekDates(referenceDate = new Date()) {
  const monday = getMonday(referenceDate)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

// "9 – 15 de noviembre de 2026", "26 oct – 1 nov de 2026" o "29 dic 2026 – 4 ene 2027"
function formatWeekRange(weekDates) {
  const first = weekDates[0]
  const last = weekDates[6]
  const sameYear = first.getFullYear() === last.getFullYear()
  const sameMonth = sameYear && first.getMonth() === last.getMonth()

  if (sameMonth) {
    const month = last.toLocaleDateString('es-ES', { month: 'long' })
    return `${first.getDate()} – ${last.getDate()} de ${month} de ${last.getFullYear()}`
  }

  const short = (date, withYear) =>
    date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      ...(withYear ? { year: 'numeric' } : {}),
    })

  return sameYear
    ? `${short(first)} – ${short(last)} de ${last.getFullYear()}`
    : `${short(first, true)} – ${short(last, true)}`
}

export {
  MEAL_TYPES,
  MEAL_TYPE_LABELS,
  DAY_LABELS,
  getMonday,
  addDays,
  toISODate,
  getWeekDates,
  formatWeekRange,
}