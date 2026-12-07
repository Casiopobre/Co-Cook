import { Button } from '../../../components/ui/Button'
import { useDeleteMeal } from '../hooks/useDeleteMeal'
import '../../groups/components/LeaveGroupConfirm.css'

export function DeleteMealConfirm({ meal, onCancel, onSuccess }) {
  const { mutate, isPending, error } = useDeleteMeal()

  const status = error?.response?.status
  const message =
    status === 404
      ? 'Esta comida ya no existe.'
      : status === 403
        ? 'Solo quien creó la comida puede eliminarla.'
        : error && 'No se pudo eliminar la comida.'

  return (
    <div className="leave-group">
      <p>
        Vas a eliminar <strong>{meal.name}</strong>. Desaparecerá de Mis comidas y ya no
        podrás modificarla.
      </p>
      <p className="leave-group__note">
        Si otras personas la tienen guardada, o está en el calendario, la despensa, la lista
        de la compra o dentro de una receta, seguirán viéndola y usándola: tú solo dejas de
        ser su autor. Si nadie más la usa, se borra del todo.
      </p>

      {message && <p role="alert" className="alert alert--error">{message}</p>}

      <div className="leave-group__actions">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isPending}>
          Cancelar
        </Button>
        <Button
          type="button"
          variant="danger"
          onClick={() => mutate(meal.id, { onSuccess })}
          disabled={isPending}
        >
          {isPending ? 'Eliminando...' : 'Eliminar'}
        </Button>
      </div>
    </div>
  )
}