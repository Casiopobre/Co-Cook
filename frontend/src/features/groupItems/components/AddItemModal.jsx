import { useState } from 'react'
import { Modal } from '../../../components/ui/Modal'
import { FormField } from '../../../components/ui/FormField'
import { Button } from '../../../components/ui/Button'
import { MealPicker } from '../../meals/components/MealPicker'
import { useAddGroupItem } from '../hooks/useGroupItemMutations'
import { scaleMacros, roundInt } from '../../../utils/macroCalculator'
import './ItemModals.css'

const MAX_GRAMS = 100000

export function AddItemModal({ kind, title, existingMealIds, onClose }) {
  const [selected, setSelected] = useState(null)
  const [grams, setGrams] = useState('500')
  const { mutate, isPending, error } = useAddGroupItem(kind)

  const quantity = Number(grams)
  const valid = Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_GRAMS
  const kcal = selected && valid ? roundInt(scaleMacros(selected, quantity).kcal) : null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!selected || !valid) return
    mutate({ meal: selected, quantityGrams: quantity }, { onSuccess: onClose })
  }

  const serverMessage =
    error?.response?.status === 409
      ? 'Esta comida ya está en la lista. Cambia su cantidad desde ahí.'
      : error && 'No se pudo añadir la comida.'

  return (
    <Modal isOpen onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="item-form" noValidate>
        <MealPicker
          selectedId={selected?.id}
          onSelect={setSelected}
          disabledIds={existingMealIds}
        />

        {selected && (
          <>
            <FormField
              id="item-grams"
              label={`Cantidad de ${selected.name} (g)`}
              type="number"
              min="1"
              max={MAX_GRAMS}
              inputMode="numeric"
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
              error={!valid ? `Indica un número entero entre 1 y ${MAX_GRAMS}` : undefined}
            />
            {kcal !== null && <p className="item-form__preview">{kcal} kcal en total</p>}
          </>
        )}

        {serverMessage && <p role="alert" className="alert alert--error">{serverMessage}</p>}

        <Button type="submit" block disabled={!selected || !valid || isPending}>
          {isPending ? 'Añadiendo...' : 'Añadir'}
        </Button>
      </form>
    </Modal>
  )
}