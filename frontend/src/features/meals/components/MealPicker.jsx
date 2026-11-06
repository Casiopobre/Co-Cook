import { useState } from 'react'
import { FormField } from '../../../components/ui/FormField'
import { SegmentedControl } from '../../../components/ui/SegmentedControl'
import { useDebounce } from '../../../hooks/useDebounce'
import { FoodSearchPanel } from '../../foods/components/FoodSearchPanel'
import { useMyMeals } from '../hooks/useMyMeals'
import { roundInt } from '../../../utils/macroCalculator'
import './MealPicker.css'

const SOURCES = [
  { value: 'off', label: 'Open Food Facts' },
  { value: 'mine', label: 'Mis comidas' },
]

// selectedId: la comida ya elegida · onSelect(meal) · disabledIds: Set de comidas que no se pueden elegir
export function MealPicker({ selectedId, onSelect, disabledIds }) {
  const [source, setSource] = useState('off')
  const [input, setInput] = useState('')
  const query = useDebounce(input)
  const { data: meals = [], isLoading, isError } = useMyMeals(query)

  return (
    <div className="meal-picker">
      <SegmentedControl
        label="Dónde buscar la comida"
        options={SOURCES}
        value={source}
        onChange={setSource}
      />

      {source === 'off' ? (
        <FoodSearchPanel
          mode="pick"
          selectedId={selectedId}
          onPick={onSelect}
          disabledIds={disabledIds}
        />
      ) : (
        <>
          <FormField
            id="meal-picker-search"
            label="Buscar en mis comidas"
            placeholder="Ej. tortilla"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            // Enter dentro de un formulario lo envía: aquí solo debe buscar
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault()
            }}
            autoComplete="off"
            autoFocus
          />

          {isLoading && <p className="meal-picker__status">Buscando...</p>}
          {isError && (
            <p className="meal-picker__status meal-picker__status--error">
              No se pudieron cargar tus comidas.
            </p>
          )}
          {!isLoading && !isError && meals.length === 0 && (
            <p className="meal-picker__status">
              {query.trim()
                ? 'Ninguna de tus comidas coincide.'
                : 'Todavía no tienes comidas guardadas.'}
            </p>
          )}

          <ul className="meal-picker__list">
            {meals.map((meal) => {
              const picked = selectedId === meal.id
              const blocked = disabledIds?.has(meal.id)
              return (
                <li key={meal.id}>
                  <button
                    type="button"
                    className={`meal-picker__item ${picked ? 'meal-picker__item--selected' : ''}`}
                    onClick={() => onSelect(meal)}
                    disabled={blocked}
                    aria-pressed={picked}
                  >
                    <span className="meal-picker__name">{meal.name}</span>
                    <span className="meal-picker__meta">
                      {blocked ? 'Ya está en la lista' : `${roundInt(meal.kcalPer100g)} kcal / 100 g`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}