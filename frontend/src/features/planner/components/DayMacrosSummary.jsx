import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MEAL_TYPES, MEAL_TYPE_LABELS, toISODate } from '../utils/weekUtils'
import { useUpdateMealPlan } from '../hooks/useUpdateMealPlan'
import { scaleMacros, sumMacros, roundInt, round1 } from '../../../utils/macroCalculator'
import './DayMacrosSummary.css'

function sumDayMacros(dayPlan) {
  const scaled = MEAL_TYPES
    .map((mealType) => dayPlan?.[mealType])
    .filter(Boolean)
    .map((entry) => scaleMacros(entry.meal, entry.quantityGrams))
  return sumMacros(scaled)
}

export function DayMacrosSummary({ selectedDate, dayPlan }) {
  const { mutate: update, isPending, variables, error } = useUpdateMealPlan()
  const [notice, setNotice] = useState(null)

  const handleCooked = (entry, cooked) => {
    setNotice(null)
    update(
      { id: entry.id, cooked },
      {
        onSuccess: () =>
          setNotice(
            cooked ? 'Se ha descontado de la despensa.' : 'Se ha devuelto a la despensa.'
          ),
      }
    )
  }

  const errorMessage =
    error?.response?.status === 404
      ? 'Esta comida ya no está en el calendario: alguien de tu grupo la ha quitado.'
      : error && 'No se pudo actualizar la comida.'

  const totals = sumDayMacros(dayPlan)
  const hasAnyMeal = MEAL_TYPES.some((mealType) => dayPlan?.[mealType])

  const formattedDate = new Date(`${selectedDate}T00:00:00`).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <section className="day-summary">
      <h2 className="day-summary__title">
        {formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1)}
      </h2>

      {!hasAnyMeal ? (
        <p className="day-summary__empty">Todavía no has planificado comidas este día.</p>
      ) : (
        <>
          <div className="day-summary__totals">
            <div className="day-summary__stat day-summary__stat--kcal">
              <span className="day-summary__value">{roundInt(totals.kcal)}</span>
              <span className="day-summary__label">kcal</span>
            </div>
            <div className="day-summary__stat">
              <span className="day-summary__value">{round1(totals.carbs)}g</span>
              <span className="day-summary__label">Carbohidratos</span>
            </div>
            <div className="day-summary__stat">
              <span className="day-summary__value">{round1(totals.proteins)}g</span>
              <span className="day-summary__label">Proteínas</span>
            </div>
            <div className="day-summary__stat">
              <span className="day-summary__value">{round1(totals.fats)}g</span>
              <span className="day-summary__label">Grasas</span>
            </div>
          </div>

          <ul className="day-summary__meals">
            {MEAL_TYPES.filter((mealType) => dayPlan?.[mealType]).map((mealType) => {
              const entry = dayPlan[mealType]
              const kcal = roundInt(scaleMacros(entry.meal, entry.quantityGrams).kcal)
              const busy = isPending && variables?.id === entry.id

              return (
                <li key={mealType} className="day-summary__meal-item">
                  <span className="day-summary__meal-type">{MEAL_TYPE_LABELS[mealType]}</span>
                  <span className="day-summary__meal-name">
                    {entry.meal.name} <small>({entry.quantityGrams} g)</small>
                  </span>
                  <span className="day-summary__meal-kcal">{kcal} kcal</span>

                  {entry.cooked ? (
                    <>
                      <span className="day-summary__cooked">✓ Cocinado</span>
                      <button
                        type="button"
                        className="day-summary__uncook"
                        onClick={() => handleCooked(entry, false)}
                        disabled={isPending}
                      >
                        {busy ? 'Devolviendo...' : 'Desmarcar'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="day-summary__cook"
                      onClick={() => handleCooked(entry, true)}
                      disabled={isPending}
                    >
                      {busy ? 'Descontando...' : 'He cocinado esto'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>

          {notice && (
            <p role="status" className="day-summary__notice">
              {notice} <Link to="/stash" className="link">Ver despensa</Link>
            </p>
          )}
          {errorMessage && <p role="alert" className="alert alert--error">{errorMessage}</p>}
        </>
      )}
    </section>
  )
}