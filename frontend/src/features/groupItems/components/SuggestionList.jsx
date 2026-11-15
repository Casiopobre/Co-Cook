import { addDays, toISODate } from '../../planner/utils/weekUtils'
import { formatQuantity } from '../../../utils/formatQuantity'
import './SuggestionList.css'

const TITLES = {
  1: 'Para lo que queda de semana',
  2: 'Para esta semana y la próxima',
  3: 'Para las próximas tres semanas',
}

const MAX_WEEKS = 3

function formatDay(iso, options) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('es-ES', options)
}

function describeRange({ from, to }) {
  if (from === to) return 'Solo hoy'
  return `Hasta el ${formatDay(to, { weekday: 'long', day: 'numeric', month: 'long' })}`
}

// Las fechas ISO se comparan como texto
function describeNeededFrom(iso) {
  if (!iso) return null
  if (iso <= toISODate(new Date())) return 'Lo necesitas desde hoy'
  if (iso === toISODate(addDays(new Date(), 1))) return 'Lo necesitas desde mañana'
  return `Lo necesitas desde el ${formatDay(iso, { weekday: 'long', day: 'numeric' })}`
}

export function SuggestionList({
  suggestions,
  range,
  isLoading,
  isError,
  onRetry,
  onExtend,
  selectedIds,
  onToggle,
  onToggleAll,
}) {
  const allSelected =
    suggestions.length > 0 && suggestions.every((s) => selectedIds.has(s.meal.id))

  return (
    <section className="suggestions" aria-labelledby="suggestions-title">
      <div className="suggestions__header">
        <div>
          <h2 id="suggestions-title" className="suggestions__title">{TITLES[range.weeks]}</h2>
          <p className="suggestions__range">{describeRange(range)}</p>
        </div>
        {suggestions.length > 0 && (
          <label className="group-items__select-all">
            <input
              type="checkbox"
              className="group-items__check"
              checked={allSelected}
              onChange={onToggleAll}
            />
            Seleccionar todo
          </label>
        )}
      </div>

      {isLoading && <p className="group-items__status">Calculando lo que falta...</p>}
      {isError && (
        <div role="alert" className="group-items__status group-items__status--error">
          <p>No se pudo calcular lo que falta.</p>
          <button type="button" className="group-items__link" onClick={onRetry}>
            Reintentar
          </button>
        </div>
      )}
      {!isLoading && !isError && suggestions.length === 0 && (
        <p className="group-items__status">
          No falta nada para lo que tienes planificado en este periodo.{' '}
          {range.weeks < MAX_WEEKS && (
            <button type="button" className="group-items__link" onClick={onExtend}>
              Incluir una semana más
            </button>
          )}
        </p>
      )}

      {suggestions.length > 0 && (
        <ul className="group-items__list">
          {suggestions.map((s) => {
            const checked = selectedIds.has(s.meal.id)
            const neededFrom = describeNeededFrom(s.neededFrom)

            return (
              <li
                key={s.meal.id}
                className={`group-items__item ${checked ? 'group-items__item--checked' : ''}`}
              >
                <input
                  type="checkbox"
                  className="group-items__check"
                  checked={checked}
                  onChange={() => onToggle(s.meal.id)}
                  aria-label={`Marcar ${s.meal.name} como comprado`}
                />
                <div className="group-items__info">
                  <span className="group-items__name">{s.meal.name}</span>
                  <span className="group-items__qty">
                    Necesitas {formatQuantity(s.neededGrams)}
                    {s.stashGrams > 0 && ` · tienes ${formatQuantity(s.stashGrams)} en la despensa`}
                    {s.listGrams > 0 && ` · ${formatQuantity(s.listGrams)} ya en la lista`}
                  </span>
                  {neededFrom && <span className="group-items__qty">{neededFrom}</span>}
                </div>
                <strong className="suggestions__missing">
                  Faltan {formatQuantity(s.missingGrams)}
                </strong>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}