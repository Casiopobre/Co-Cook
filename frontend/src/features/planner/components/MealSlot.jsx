import { scaleMacros, roundInt } from '../../../utils/macroCalculator'
import { SaveMealButton } from './SaveMealButton'
import './MealSlot.css'

export function MealSlot({ entry, onAdd, onEdit, onRemove }) {
  if (!entry) {
    return (
      <button type="button" className="meal-slot meal-slot--empty" onClick={onAdd}>
        <span className="meal-slot__plus">+</span>
      </button>
    )
  }

  const { meal, quantityGrams, cooked } = entry
  const kcal = roundInt(scaleMacros(meal, quantityGrams).kcal)

  return (
    <div className="meal-slot meal-slot--filled">
      <p className="meal-slot__name">{meal.name}</p>
      {cooked ? (
        <p
          className="meal-slot__qty meal-slot__qty--cooked"
          title="Cocinado. Desmárcalo en el resumen del día para cambiar la cantidad"
        >
          ✓ {quantityGrams} g · {kcal} kcal
        </p>
      ) : (
        <button
          type="button"
          className="meal-slot__qty"
          onClick={() => onEdit(entry)}
          aria-label={`Cambiar la cantidad de ${meal.name}`}
          title="Cambiar cantidad"
        >
          {quantityGrams} g · {kcal} kcal
        </button>
      )}
      <button type="button" className="meal-slot__remove" onClick={onRemove} aria-label="Quitar comida">
        ×
      </button>
      <SaveMealButton meal={meal} />
    </div>
  )
}