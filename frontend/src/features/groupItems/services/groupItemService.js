import axiosClient from '../../../api/axiosClient'
import { ENDPOINTS } from '../../../api/endpoints'
import { MOCK_MEALS } from '../../meals/mocks/mockMeals'
import { addDays, getMonday, toISODate } from '../../planner/utils/weekUtils'


const MOCK = import.meta.env.VITE_MOCK_GROUP_ITEMS === 'true'

const fakeDelay = (data, ms = 300) =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms))

// Simula los errores de Axios para probar los mensajes
const fakeError = (status, message) =>
  Promise.reject({ response: { status, data: { message } } })

// stash → /groups/{id}/stash, shopping → /groups/{id}/shopping-list
const ROUTES = { stash: ENDPOINTS.stash, shopping: ENDPOINTS.shoppingList }

const byName = (a, b) => a.meal.name.localeCompare(b.meal.name, 'es')

const mondayOfWeek = getMonday(new Date())
const dayOf = (offset) => toISODate(addDays(mondayOfWeek, offset))

let nextMockId = 1000
const mockState = {
  stash: MOCK_MEALS.slice(0, 2).map((meal, i) => ({
    id: i + 1,
    meal,
    quantityGrams: [500, 1200][i],
  })),
  shopping: MOCK_MEALS.slice(2, 4).map((meal, i) => ({
    id: i + 10,
    meal,
    quantityGrams: [300, 800][i],
  })),
}

let mockSuggestions = [
  {
    meal: MOCK_MEALS[4], neededGrams: 800, stashGrams: 200, listGrams: 0, missingGrams: 600,
    neededFrom: toISODate(new Date()), week: 1
  },
  {
    meal: MOCK_MEALS[5], neededGrams: 450, stashGrams: 0, listGrams: 0, missingGrams: 450,
    neededFrom: toISODate(addDays(new Date(), 1)), week: 1
  },
  {
    meal: MOCK_MEALS[6], neededGrams: 300, stashGrams: 0, listGrams: 0, missingGrams: 300,
    neededFrom: dayOf(8), week: 2
  },   // martes de la semana siguiente
  {
    meal: MOCK_MEALS[7], neededGrams: 500, stashGrams: 100, listGrams: 0, missingGrams: 400,
    neededFrom: dayOf(15), week: 3
  },  // martes de dos semanas más allá
]

export function mockConsumeStash(meal, grams, depth = 0, consumed = new Map()) {
  if (!MOCK) return consumed

  const row = mockState.stash.find((s) => s.meal.id === meal.id)
  const fromStash = Math.min(row?.quantityGrams ?? 0, grams)
  if (row && fromStash > 0) {
    const left = Math.round(row.quantityGrams - fromStash)
    const taken = row.quantityGrams - left
    consumed.set(meal.id, { meal, grams: (consumed.get(meal.id)?.grams ?? 0) + taken })
    mockState.stash =
      left <= 0
        ? mockState.stash.filter((s) => s.id !== row.id)
        : mockState.stash.map((s) => (s.id === row.id ? { ...s, quantityGrams: left } : s))
  }

  const remaining = grams - fromStash
  const parts = meal.ingredients ?? []
  const total = parts.reduce((sum, p) => sum + p.quantityGrams, 0)
  if (remaining <= 0 || parts.length === 0 || total <= 0 || depth >= 8) return consumed

  parts.forEach((p) =>
    mockConsumeStash(p.meal, (remaining * p.quantityGrams) / total, depth + 1, consumed)
  )
  return consumed
}

// Devuelve a la despensa de prueba lo que se descontó: [{ meal, grams }]
export function mockRestoreStash(consumed) {
  if (!MOCK) return
  for (const { meal, grams } of consumed) {
    const row = mockState.stash.find((s) => s.meal.id === meal.id)
    mockState.stash = row
      ? mockState.stash.map((s) =>
        s.id === row.id ? { ...s, quantityGrams: s.quantityGrams + grams } : s
      )
      : [...mockState.stash, { id: nextMockId++, meal, quantityGrams: grams }]
  }
}

export const groupItemService = {
  list: (kind, groupId) => {
    if (MOCK) return fakeDelay([...mockState[kind]].sort(byName))
    return axiosClient.get(ROUTES[kind].list(groupId))
  },

  add: (kind, groupId, { meal, quantityGrams }) => {
    if (MOCK) {
      if (mockState[kind].some((i) => i.meal.id === meal.id)) {
        return fakeError(409, 'Esta comida ya está en la lista')
      }
      const created = { id: nextMockId++, meal, quantityGrams }
      mockState[kind] = [...mockState[kind], created]
      return fakeDelay(created)
    }
    return axiosClient.post(ROUTES[kind].list(groupId), { mealId: meal.id, quantityGrams })
  },

  update: (kind, groupId, id, quantityGrams) => {
    if (MOCK) {
      if (!mockState[kind].some((i) => i.id === id)) {
        return fakeError(404, 'Elemento no encontrado')
      }
      // Objeto nuevo, sin modificar el anterior: React Query compara por contenido
      mockState[kind] = mockState[kind].map((i) => (i.id === id ? { ...i, quantityGrams } : i))
      return fakeDelay(mockState[kind].find((i) => i.id === id))
    }
    return axiosClient.patch(ROUTES[kind].item(groupId, id), { quantityGrams })
  },

  remove: (kind, groupId, id) => {
    if (MOCK) {
      mockState[kind] = mockState[kind].filter((i) => i.id !== id)
      return fakeDelay(null)
    }
    return axiosClient.delete(ROUTES[kind].item(groupId, id))
  },

  suggestions: (groupId, { from, to, weeks }) => {
    if (MOCK) return fakeDelay(mockSuggestions.filter((s) => s.week <= weeks))
    return axiosClient.get(ENDPOINTS.shoppingSuggestions(groupId), { params: { from, to } })
  },


  // Mueve elementos de la lista de la compra a la despensa, todo o nada
  // Mueve a la despensa elementos de la lista y/o sugerencias del planificador, todo o nada
  purchase: (groupId, { itemIds = [], plannedItems = [] }) => {
    if (MOCK) {
      if (itemIds.length === 0 && plannedItems.length === 0) {
        return fakeError(400, 'Indica al menos un elemento')
      }

      const items = mockState.shopping.filter((i) => itemIds.includes(i.id))
      if (items.length !== new Set(itemIds).size) return fakeError(404, 'Elemento no encontrado')

      const allowed = new Set(mockSuggestions.map((s) => s.meal.id))
      if (plannedItems.some((p) => !allowed.has(p.mealId))) {
        return fakeError(404, 'Elemento no encontrado')
      }

      // Lo que entra en la despensa, por comida
      const toAdd = new Map()
      const add = (meal, grams) =>
        toAdd.set(meal.id, { meal, grams: (toAdd.get(meal.id)?.grams ?? 0) + grams })
      items.forEach((i) => add(i.meal, i.quantityGrams))
      plannedItems.forEach((p) =>
        add(mockSuggestions.find((s) => s.meal.id === p.mealId).meal, p.quantityGrams)
      )

      const updated = []
      for (const { meal, grams } of toAdd.values()) {
        const existing = mockState.stash.find((s) => s.meal.id === meal.id)
        if (existing) {
          const merged = { ...existing, quantityGrams: existing.quantityGrams + grams }
          mockState.stash = mockState.stash.map((s) => (s.id === existing.id ? merged : s))
          updated.push(merged)
        } else {
          const created = { id: nextMockId++, meal, quantityGrams: grams }
          mockState.stash = [...mockState.stash, created]
          updated.push(created)
        }
      }

      mockState.shopping = mockState.shopping.filter((i) => !itemIds.includes(i.id))
      mockSuggestions = mockSuggestions.filter(
        (s) => !plannedItems.some((p) => p.mealId === s.meal.id)
      )
      return fakeDelay(updated)
    }
    return axiosClient.post(ENDPOINTS.purchases(groupId), { itemIds, plannedItems })
  },
}
