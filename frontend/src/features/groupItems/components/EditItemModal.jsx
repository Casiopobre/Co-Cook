import { useState } from 'react'
import { Modal } from '../../../components/ui/Modal'
import { FormField } from '../../../components/ui/FormField'
import { Button } from '../../../components/ui/Button'
import { useUpdateGroupItem } from '../hooks/useGroupItemMutations'
import { scaleMacros, roundInt } from '../../../utils/macroCalculator'
import { formatQuantity } from '../../../utils/formatQuantity'
import './ItemModals.css'

const MAX_GRAMS = 100000

export function EditItemModal({ kind, item, onClose }) {
  const [grams, setGrams] = useState(String(item.quantityGrams))
  const { mutate, isPending, error } = useUpdateGroupItem(kind)

  const quantity = Number(grams)
  const valid = Number.isInteger(quantity) && quantity > 0 && quantity <= MAX_GRAMS
  const changed = valid && quantity !== item.quantityGrams
  const kcal = valid ? roundInt(scaleMacros(item.meal, quantity).kcal) : null

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!changed) return
    mutate({ id: item.id, quantityGrams: quantity }, { onSuccess: onClose })
  }

  const serverMessage =
    error?.response?.status === 404
      ? 'Este elemento ya no está en la lista: otra persona del grupo lo ha quitado.'
      : error && 'No se pudo cambiar la cantidad.'

  return (
    <Modal isOpen onClose={onClose} title="Cambiar cantidad">
      <form onSubmit={handleSubmit} className="item-form" noValidate>
        <p className="item-form__meal">
          <strong>{item.meal.name}</strong>
          <span className="item-form__hint">Ahora: {formatQuantity(item.quantityGrams)}</span>
        </p>

        <FormField
          id="item-grams"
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
        {kcal !== null && <p className="item-form__preview">{kcal} kcal en total</p>}

        {serverMessage && <p role="alert" className="alert alert--error">{serverMessage}</p>}

        <Button type="submit" block disabled={!changed || isPending}>
          {isPending ? 'Guardando...' : 'Guardar cantidad'}
        </Button>
      </form>
    </Modal>
  )
}