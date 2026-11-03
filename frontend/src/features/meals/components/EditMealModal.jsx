import { Modal } from '../../../components/ui/Modal'
import { useMealDetail } from '../hooks/useMealDetail'
import { ValuesMealForm } from './ValuesMealForm'
import { IngredientsMealForm } from './IngredientsMealForm'

export function EditMealModal({ mealId, onClose }) {
  const { data: meal, isLoading, isError } = useMealDetail(mealId)

  return (
    <Modal isOpen onClose={onClose} title="Editar comida">
      {isLoading && <p>Cargando...</p>}
      {isError && (
        <p role="alert" className="alert alert--error">No se pudo cargar la comida.</p>
      )}

      {meal && (
        <div className="create-meal">
          {meal.copyOnEdit && (
            <p className="alert alert--warning">
              Esta comida la creó otra persona (o viene del catálogo). Al guardar se creará tu
              propia copia con los cambios, que sustituirá a la original en Mis comidas. La
              original no cambia para nadie más.
            </p>
          )}

          {meal.ingredients.length > 0 ? (
            <IngredientsMealForm existing={meal} onSuccess={onClose} />
          ) : (
            <ValuesMealForm existing={meal} onSuccess={onClose} />
          )}
        </div>
      )}
    </Modal>
  )
}