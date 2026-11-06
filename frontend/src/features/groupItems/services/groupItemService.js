import axiosClient from '../../../api/axiosClient'
import { ENDPOINTS } from '../../../api/endpoints'
import { MOCK_MEALS } from '../../meals/mocks/mockMeals'

const MOCK = import.meta.env.VITE_MOCK_GROUP_ITEMS === 'true'

const fakeDelay = (data, ms = 300) =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms))

// Simula los errores de Axios para probar los mensajes
const fakeError = (status, message) =>
  Promise.reject({ response: { status, data: { message } } })

// stash → /groups/{id}/stash, shopping → /groups/{id}/shopping-list
const ROUTES = { stash: ENDPOINTS.stash, shopping: ENDPOINTS.shoppingList }

const byName = (a, b) => a.meal.name.localeCompare(b.meal.name, 'es')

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

  // Mueve elementos de la lista de la compra a la despensa, todo o nada
  purchase: (groupId, itemIds) => {
    if (MOCK) {
      const items = mockState.shopping.filter((i) => itemIds.includes(i.id))
      if (items.length !== new Set(itemIds).size) {
        return fakeError(404, 'Elemento no encontrado')
      }

      const updated = []
      for (const item of items) {
        const existing = mockState.stash.find((s) => s.meal.id === item.meal.id)
        if (existing) {
          const merged = {
            ...existing,
            quantityGrams: existing.quantityGrams + item.quantityGrams,
          }
          mockState.stash = mockState.stash.map((s) => (s.id === existing.id ? merged : s))
          updated.push(merged)
        } else {
          const created = { id: nextMockId++, meal: item.meal, quantityGrams: item.quantityGrams }
          mockState.stash = [...mockState.stash, created]
          updated.push(created)
        }
      }

      mockState.shopping = mockState.shopping.filter((i) => !itemIds.includes(i.id))
      return fakeDelay(updated)
    }
    return axiosClient.post(ENDPOINTS.purchases(groupId), { itemIds })
  },
}