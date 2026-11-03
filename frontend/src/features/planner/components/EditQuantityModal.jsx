// src/features/planner/components/EditQuantityModal.jsx
import { useState } from 'react'
import { Modal } from '../../../components/ui/Modal'
import { FormField } from '../../../components/ui/FormField'
import { Button } from '../../../components/ui/Button'
import { useUpdateMealPlan } from '../hooks/useUpdateMealPlan'
import { scaleMacros, roundInt, round1 } from '../../../utils/macroCalculator'
import { MEAL_TYPE_LABELS } from '../utils/weekUtils'
import './EditQuantityModal.css'

const MAX_GRAMS = 5000

export function EditQuantityModal({ entry, onClose }) {
  const { meal, mealType, quantityGrams } = entry
  const [grams, setGrams] = useState(String(quantityGrams))
  const { mutate, isPending, error } = useUpdateMealPlan()

  const quantity = Number(grams)
  const valid = Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_GRAMS
  const changed = valid && quantity !== quantityGrams
  const preview = valid ? scaleMacros(meal, quantity) : null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!changed) return
    mutate({ id: entry.id, quantityGrams: quantity }, { onSuccess: onClose })
  }

  const serverMessage =
    error?.response?.status === 404
      ? 'Esta comida ya no está en el calendario: alguien de tu grupo la ha quitado.'
      : error && 'No se pudo cambiar la cantidad.'

  return (
    <Modal isOpen onClose={onClose} title="Cambiar cantidad">
      <form onSubmit={handleSubmit} className="edit-qty" noValidate>
        <p className="edit-qty__meal">
          <strong>{meal.name}</strong>
          <span>{MEAL_TYPE_LABELS[mealType]}</span>
        </p>

        <FormField
          id="edit-qty-grams"
          label="Cantidad (g)"
          type="number"
          min="1"
          max={MAX_GRAMS}
          inputMode="numeric"
          value={grams}
          onChange={(e) => setGrams(e.target.value)}
          error={!valid ? `Indica un número entero entre 1 y ${MAX_GRAMS}` : undefined}
          autoFocus
        />

        {preview && (
          <p className="edit-qty__preview">
            {roundInt(preview.kcal)} kcal · C {round1(preview.carbs)} g · P{' '}
            {round1(preview.proteins)} g · G {round1(preview.fats)} g
          </p>
        )}

        {serverMessage && <p role="alert" className="alert alert--error">{serverMessage}</p>}

        <Button type="submit" block disabled={!changed || isPending}>
          {isPending ? 'Guardando...' : 'Guardar cantidad'}
        </Button>
      </form>
    </Modal>
  )
}