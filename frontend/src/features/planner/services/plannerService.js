import axiosClient from '../../../api/axiosClient'
import { ENDPOINTS } from '../../../api/endpoints'
import { MOCK_MEAL_PLANS } from '../mocks/mockMealPlans'
import { mockConsumeStash, mockRestoreStash } from '../../groupItems/services/groupItemService'


const MOCK_PLANNER = import.meta.env.VITE_MOCK_PLANNER === 'true'

const fakeDelay = (data, ms = 300) =>
  new Promise((resolve) => setTimeout(() => resolve(data), ms))

// Simula persistencia en memoria durante la sesión del navegador,
// para que añadir/quitar comidas se refleje mientras desarrollas
let mockState = [...MOCK_MEAL_PLANS]
let nextMockId = 1000

export const plannerService = {
  getByRange: (groupId, from, to) => {
    if (MOCK_PLANNER) {
      const filtered = mockState.filter((mp) => mp.date >= from && mp.date <= to)
      return fakeDelay(filtered)
    }
    return axiosClient.get(ENDPOINTS.mealPlans.byGroupAndRange(groupId, from, to))
  },

  assign: (groupId, { date, mealType, meal, quantityGrams }) => {
    if (MOCK_PLANNER) {
      // como el backend: una franja ocupada es un 409, no se sustituye en silencio
      const taken = mockState.some((mp) => mp.date === date && mp.mealType === mealType)
      if (taken) {
        return Promise.reject({
          response: { status: 409, data: { message: 'Ya hay una comida planificada en esta franja' } },
        })
      }
      const newEntry = { id: nextMockId++, date, mealType, meal, quantityGrams }
      mockState.push(newEntry)
      return fakeDelay(newEntry)
    }
    return axiosClient.post(ENDPOINTS.mealPlans.create(groupId), {
      date, mealType, mealId: meal.id, quantityGrams,
    })
  },

  remove: (groupId, id) => {
    if (MOCK_PLANNER) {
      mockState = mockState.filter((mp) => mp.id !== id)
      return fakeDelay(null)
    }
    return axiosClient.delete(ENDPOINTS.mealPlans.delete(groupId, id))
  },

  update: (groupId, id, changes) => {
    if (MOCK_PLANNER) {
      const reject = (status, message) =>
        Promise.reject({ response: { status, data: { message } } })

      const entry = mockState.find((mp) => mp.id === id)
      if (!entry) return reject(404, 'Entrada del planificador no encontrada')
      if (changes.cooked === undefined && changes.quantityGrams == null) {
        return reject(400, 'Indica qué quieres cambiar')
      }

      // Objetos nuevos, sin modificar los anteriores: React Query compara por contenido
      let updated = { ...entry }

      // 1) Desmarcar: se devuelve a la despensa lo que se descontó
      if (changes.cooked === false && updated.cooked) {
        mockRestoreStash(updated.consumed ?? [])
        updated = { ...updated, cooked: false, consumed: [] }
      }

      // 2) Cantidad
      if (changes.quantityGrams != null) {
        if (updated.cooked) {
          return reject(409, 'Esta comida está cocinada: desmárcala antes de cambiar su cantidad')
        }
        updated = { ...updated, quantityGrams: changes.quantityGrams }
      }

      // 3) Cocinar
      if (changes.cooked === true && !updated.cooked) {
        const consumed = mockConsumeStash(updated.meal, updated.quantityGrams)
        updated = { ...updated, cooked: true, consumed: [...consumed.values()] }
      }

      mockState = mockState.map((mp) => (mp.id === id ? updated : mp))
      return fakeDelay(updated)
    }
    return axiosClient.patch(ENDPOINTS.mealPlans.update(groupId, id), changes)
  },
}