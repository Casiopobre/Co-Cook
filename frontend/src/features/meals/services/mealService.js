import axiosClient from '../../../api/axiosClient'
import { ENDPOINTS } from '../../../api/endpoints'
import { MOCK_MEALS } from '../mocks/mockMeals'

const MOCK = import.meta.env.VITE_MOCK_MEALS === 'true'

const fakeDelay = (data, ms = 300) =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms))

// Simula los errores de Axios para probar los mensajes de los formularios
const fakeError = (status, message) =>
  Promise.reject({ response: { status, data: { message } } })

// Productos de catálogo de prueba: existen para todos, pero no están en tu colección
const MOCK_CATALOG = [
  { id: 2001, name: 'Leche entera (Hacendado)', kcalPer100g: 63, carbsPer100g: 4.7, proteinsPer100g: 3.1, fatsPer100g: 3.6 },
  { id: 2002, name: 'Leche semidesnatada (Pascual)', kcalPer100g: 46, carbsPer100g: 4.8, proteinsPer100g: 3.2, fatsPer100g: 1.6 },
  { id: 2003, name: 'Atún claro en aceite (Calvo)', kcalPer100g: 198, carbsPer100g: 0, proteinsPer100g: 26, fatsPer100g: 10 },
  { id: 2004, name: 'Pan integral', kcalPer100g: 247, carbsPer100g: 41, proteinsPer100g: 13, fatsPer100g: 3.4 },
  { id: 2005, name: 'Yogur natural (Danone)', kcalPer100g: 61, carbsPer100g: 4.7, proteinsPer100g: 3.5, fatsPer100g: 3.3 },
].map((m) => ({ ...m, fromCatalog: true }))

// Persistencia en memoria mientras dure la pestaña
let mockState = [
  ...MOCK_MEALS.map((m, i) => (i === 0 ? { ...m, createdById: 1 } : m)),
  ...MOCK_CATALOG,
]
let mockSavedIds = new Set(MOCK_MEALS.slice(0, 3).map((m) => m.id)) // "mis comidas"
let nextMockId = 1000

const round1 = (n) => Math.round(n * 10) / 10

// Calcula los valores por 100 g de un plato a partir de sus ingredientes,
// igual que hace el backend. Los ingredientes deben estar en tu colección
// Calcula los valores por 100 g de un plato; igual que el backend.
// "original" es la comida que se está editando: sus ingredientes se conservan
function buildFromIngredients(ingredients, original = null) {
  let kcal = 0, carbs = 0, proteins = 0, fats = 0, totalGrams = 0

  for (const item of ingredients) {
    const found = mockState.find((m) => m.id === item.ingredientId)
    const usable =
      found &&
      (found.fromCatalog ||
        mockSavedIds.has(found.id) ||
        original?.ingredients?.some((i) => i.meal.id === found.id))
    if (!usable) return null

    const factor = item.quantityGrams / 100
    kcal += found.kcalPer100g * factor
    carbs += found.carbsPer100g * factor
    proteins += found.proteinsPer100g * factor
    fats += found.fatsPer100g * factor
    totalGrams += item.quantityGrams
  }

  const per100 = 100 / totalGrams
  return {
    kcalPer100g: round1(kcal * per100),
    carbsPer100g: round1(carbs * per100),
    proteinsPer100g: round1(proteins * per100),
    fatsPer100g: round1(fats * per100),
  }
}

const toMockIngredients = (ingredients) =>
  (ingredients ?? []).map((i) => ({
    meal: mockState.find((m) => m.id === i.ingredientId),
    quantityGrams: i.quantityGrams,
  }))


export const mealService = {
  // Mi colección, filtrada por nombre
  getMine: (userId, q = '', limit = 50) => {
    if (MOCK) {
      const term = q.trim().toLowerCase()
      return fakeDelay(
        mockState
          .filter((m) => mockSavedIds.has(m.id) && m.name.toLowerCase().includes(term))
          .slice(0, limit)
      )
    }
    return axiosClient.get(ENDPOINTS.users.meals(userId), { params: { q, limit } })
  },

  // Catálogo público importado de Open Food Facts
  searchCatalog: (q, limit = 20, signal) => {
    if (MOCK) {
      const term = q.trim().toLowerCase()
      return fakeDelay(
        mockState.filter((m) => m.fromCatalog && m.name.toLowerCase().includes(term)).slice(0, limit),
        400
      )
    }
    return axiosClient.get(ENDPOINTS.meals.list, { params: { q, limit }, signal })
  },

  getDetail: (id, userId) => {
    if (MOCK) {
      const meal = mockState.find((m) => m.id === id)
      if (!meal) return fakeError(404, 'Comida no encontrada')
      return fakeDelay({
        ...meal,
        copyOnEdit: meal.createdById !== userId,
        ingredients: meal.ingredients ?? [],
      })
    }
    return axiosClient.get(ENDPOINTS.meals.byId(id))
  },

  // userId solo lo usa el mock; el backend lo saca del token
  create: (data, userId) => {
    if (MOCK) {
      const name = data.name.trim()
      const duplicated = mockState.some(
        (m) => mockSavedIds.has(m.id) && m.name.toLowerCase() === name.toLowerCase()
      )
      if (duplicated) return fakeError(409, `Ya tienes una comida llamada "${name}"`)

      const isComposite = data.ingredients?.length > 0
      const macros = isComposite
        ? buildFromIngredients(data.ingredients)
        : {
          kcalPer100g: data.kcalPer100g,
          carbsPer100g: data.carbsPer100g,
          proteinsPer100g: data.proteinsPer100g,
          fatsPer100g: data.fatsPer100g,
        }
      if (!macros) return fakeError(400, 'Ingrediente no encontrado')

      const created = {
        id: nextMockId++,
        name,
        createdById: userId,
        ingredients: isComposite ? toMockIngredients(data.ingredients) : [],
        ...macros,
      }
      mockState = [...mockState, created]
      mockSavedIds.add(created.id) // lo que creas queda en tu colección
      return fakeDelay(created)
    }
    return axiosClient.post(ENDPOINTS.meals.create, data)
  },

  // Añadir a mi colección una comida del catálogo o una que veo en el calendario
  save: (userId, mealId) => {
    if (MOCK) {
      mockSavedIds.add(mealId)
      return fakeDelay(mockState.find((m) => m.id === mealId))
    }
    return axiosClient.put(ENDPOINTS.users.meal(userId, mealId))
  },

  // Quitarla de mi colección (no la borra: otros pueden tenerla)
  unsave: (userId, mealId) => {
    if (MOCK) {
      mockSavedIds.delete(mealId)
      return fakeDelay(null)
    }
    return axiosClient.delete(ENDPOINTS.users.meal(userId, mealId))
  },

  // Si es tuya se modifica; si no, se crea tu copia y sustituye a la original en tu colección
  update: (id, data, userId) => {
    if (MOCK) {
      const original = mockState.find((m) => m.id === id)
      if (!original) return fakeError(404, 'Comida no encontrada')

      const author = original.createdById === userId
      if (!author && !mockSavedIds.has(id)) return fakeError(404, 'Comida no encontrada')

      const name = data.name.trim()
      const duplicated = mockState.some(
        (m) => m.id !== id && mockSavedIds.has(m.id) && m.name.toLowerCase() === name.toLowerCase()
      )
      if (duplicated) return fakeError(409, `Ya tienes una comida llamada "${name}"`)

      const isComposite = data.ingredients?.length > 0
      const macros = isComposite
        ? buildFromIngredients(data.ingredients, original)
        : {
          kcalPer100g: data.kcalPer100g,
          carbsPer100g: data.carbsPer100g,
          proteinsPer100g: data.proteinsPer100g,
          fatsPer100g: data.fatsPer100g,
        }
      if (!macros) return fakeError(400, 'Ingrediente no encontrado')

      const ingredients = isComposite ? toMockIngredients(data.ingredients) : []

      if (author) {
        const updated = { ...original, name, ingredients, ...macros }
        mockState = mockState.map((m) => (m.id === id ? updated : m))
        return fakeDelay(updated)
      }

      const copy = { id: nextMockId++, name, createdById: userId, ingredients, ...macros }
      mockState = [...mockState, copy]
      mockSavedIds.delete(id)
      mockSavedIds.add(copy.id)
      return fakeDelay(copy)
    }
    return axiosClient.put(ENDPOINTS.meals.byId(id), data)
  },
  delete: (id, userId) => {
    if (MOCK) {
      const meal = mockState.find((m) => m.id === id)
      if (!meal) return fakeError(404, 'Comida no encontrada')
      if (meal.createdById !== userId) {
        return fakeError(403, 'Solo quien creó la comida puede eliminarla')
      }
      // Sale de tu colección y pierde la autor; la fila sigue por si otras personas la usan
      mockSavedIds.delete(id)
      mockState = mockState.map((m) => (m.id === id ? { ...m, createdById: null } : m))
      return fakeDelay(null)
    }
    return axiosClient.delete(ENDPOINTS.meals.byId(id))
  },
}