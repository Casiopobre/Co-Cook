import { Link } from 'react-router-dom'
import { Button } from '../../../components/ui/Button'
import { useGroupItems } from '../hooks/useGroupItems'
import { useRemoveGroupItem, usePurchase } from '../hooks/useGroupItemMutations'
import { usePlannerLink } from '../hooks/usePlannerLink'
import { useShoppingSuggestions } from '../hooks/useShoppingSuggestions'
import { AddItemModal } from './AddItemModal'
import { EditItemModal } from './EditItemModal'
import { PlannerLinkPanel } from './PlannerLinkPanel'
import { SuggestionList } from './SuggestionList'
import { scaleMacros, roundInt } from '../../../utils/macroCalculator'
import { formatQuantity } from '../../../utils/formatQuantity'
import { useMemo, useState } from 'react'
import { suggestionRange } from '../utils/suggestionRange'
import './GroupItemsPage.css'

const KINDS = {
  stash: {
    title: 'Despensa',
    subtitle: 'Lo que tenéis en casa. Lo ve y lo modifica todo el grupo.',
    addLabel: 'Añadir a la despensa',
    addTitle: 'Añadir a la despensa',
    empty: 'La despensa está vacía. Añade lo que tengáis en casa.',
    selectable: false,
  },
  shopping: {
    title: 'Lista de la compra',
    subtitle: 'Lo que falta por comprar. Al marcarlo como comprado, pasa a la despensa.',
    addLabel: 'Añadir a la lista',
    addTitle: 'Añadir a la lista de la compra',
    empty: 'No hay nada pendiente de comprar.',
    selectable: true,
  },
}

export default function GroupItemsPage({ kind }) {
  const config = KINDS[kind]

  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selectedIds, setSelectedIds] = useState(() => new Set()) // elementos de la lista
  const [selectedMealIds, setSelectedMealIds] = useState(() => new Set()) // sugerencias
  const [notice, setNotice] = useState(null)

  const { data: items = [], isLoading, isError, refetch } = useGroupItems(kind)
  const remove = useRemoveGroupItem(kind)
  const purchase = usePurchase()

  // Vínculo con el planificador (solo en la lista de la compra)
  const link = usePlannerLink()
  const range = useMemo(() => suggestionRange(link.weeks), [link.weeks])
  const showSuggestions = config.selectable && link.enabled
  const suggestionsQuery = useShoppingSuggestions(range, showSuggestions)
  const suggestions = showSuggestions ? (suggestionsQuery.data ?? []) : []

  // Se descartan los seleccionados que ya no están (otra persona los quitó o los compró)
  const selected = items.filter((item) => selectedIds.has(item.id))
  const selectedPlanned = suggestions.filter((s) => selectedMealIds.has(s.meal.id))
  const selectedCount = selected.length + selectedPlanned.length
  const allSelected = items.length > 0 && selected.length === items.length

  const toggleOne = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () =>
    setSelectedIds(allSelected ? new Set() : new Set(items.map((item) => item.id)))

  const toggleSuggestion = (mealId) =>
    setSelectedMealIds((prev) => {
      const next = new Set(prev)
      if (next.has(mealId)) next.delete(mealId)
      else next.add(mealId)
      return next
    })

  const toggleAllSuggestions = () =>
    setSelectedMealIds(
      selectedPlanned.length === suggestions.length
        ? new Set()
        : new Set(suggestions.map((s) => s.meal.id))
    )

  const handlePurchase = () => {
    setNotice(null)
    purchase.mutate(
      {
        itemIds: selected.map((item) => item.id),
        plannedItems: selectedPlanned.map((s) => ({
          mealId: s.meal.id,
          quantityGrams: s.missingGrams,
        })),
      },
      {
        onSuccess: (updated) => {
          setSelectedIds(new Set())
          setSelectedMealIds(new Set())
          setNotice(
            updated.length === 1
              ? 'Un elemento ha pasado a la despensa.'
              : `${updated.length} elementos han pasado a la despensa.`
          )
        },
      }
    )
  }

  const purchaseMessage =
    purchase.error?.response?.status === 404
      ? 'Alguno de los elementos ya no está en la lista o ya no hace falta: la lista se ha actualizado.'
      : purchase.error && 'No se pudo completar la compra.'

  return (
    <section className="group-items" aria-labelledby="group-items-title">
      <header className="group-items__header">
        <div>
          <h1 id="group-items-title" className="group-items__title">{config.title}</h1>
          <p className="group-items__subtitle">{config.subtitle}</p>
        </div>

        <div className="group-items__actions">
          {config.selectable && selectedCount > 0 && (
            <Button onClick={handlePurchase} disabled={purchase.isPending}>
              {purchase.isPending ? 'Moviendo...' : `Marcar como comprados (${selectedCount})`}
            </Button>
          )}
          <Button
            variant={config.selectable && selectedCount > 0 ? 'secondary' : 'primary'}
            onClick={() => setAdding(true)}
          >
            {config.addLabel}
          </Button>
        </div>
      </header>

      {config.selectable && <PlannerLinkPanel link={link} />}

      {notice && (
        <p role="status" className="group-items__notice">
          {notice} <Link to="/stash" className="link">Ver despensa</Link>
        </p>
      )}
      {purchaseMessage && <p role="alert" className="alert alert--error">{purchaseMessage}</p>}
      {remove.isError && (
        <p role="alert" className="alert alert--error">No se pudo quitar el elemento.</p>
      )}

      {showSuggestions && (
        <SuggestionList
          suggestions={suggestions}
          range={range}
          isLoading={suggestionsQuery.isLoading}
          isError={suggestionsQuery.isError}
          onRetry={() => suggestionsQuery.refetch()}
          onExtend={() => link.setWeeks(link.weeks + 1)}
          selectedIds={selectedMealIds}
          onToggle={toggleSuggestion}
          onToggleAll={toggleAllSuggestions}
        />
      )}

      {showSuggestions && <h2 className="group-items__section-title">Añadidos a mano</h2>}

      {isLoading && <p className="group-items__status">Cargando...</p>}
      {isError && (
        <div role="alert" className="group-items__status group-items__status--error">
          <p>No se pudo cargar la lista.</p>
          <button type="button" className="group-items__link" onClick={() => refetch()}>
            Reintentar
          </button>
        </div>
      )}
      {!isLoading && !isError && items.length === 0 && (
        <p className="group-items__status">
          {showSuggestions ? 'No hay nada añadido a mano.' : config.empty}
        </p>
      )}

      {items.length > 0 && (
        <>
          <div className="group-items__toolbar">
            {config.selectable ? (
              <label className="group-items__select-all">
                <input
                  type="checkbox"
                  className="group-items__check"
                  checked={allSelected}
                  onChange={toggleAll}
                />
                Seleccionar todo
              </label>
            ) : (
              <span />
            )}
            <span>
              {items.length} {items.length === 1 ? 'elemento' : 'elementos'}
            </span>
          </div>

          <ul className="group-items__list">
            {items.map((item) => {
              const kcal = roundInt(scaleMacros(item.meal, item.quantityGrams).kcal)
              const checked = selectedIds.has(item.id)

              return (
                <li
                  key={item.id}
                  className={`group-items__item ${checked ? 'group-items__item--checked' : ''}`}
                >
                  {config.selectable && (
                    <input
                      type="checkbox"
                      className="group-items__check"
                      checked={checked}
                      onChange={() => toggleOne(item.id)}
                      aria-label={`Marcar ${item.meal.name} como comprado`}
                    />
                  )}

                  <div className="group-items__info">
                    <span className="group-items__name">{item.meal.name}</span>
                    <span className="group-items__qty">
                      {formatQuantity(item.quantityGrams)} · {kcal} kcal
                    </span>
                  </div>

                  <div className="group-items__row-actions">
                    <button
                      type="button"
                      className="group-items__edit"
                      onClick={() => setEditing(item)}
                      aria-label={`Cambiar la cantidad de ${item.meal.name}`}
                    >
                      Cantidad
                    </button>
                    <button
                      type="button"
                      className="group-items__remove"
                      onClick={() => remove.mutate(item.id)}
                      disabled={remove.isPending}
                      aria-label={`Quitar ${item.meal.name}`}
                    >
                      Quitar
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {adding && (
        <AddItemModal
          kind={kind}
          title={config.addTitle}
          existingMealIds={new Set(items.map((item) => item.meal.id))}
          onClose={() => setAdding(false)}
        />
      )}
      {editing && (
        <EditItemModal kind={kind} item={editing} onClose={() => setEditing(null)} />
      )}
    </section>
  )
}