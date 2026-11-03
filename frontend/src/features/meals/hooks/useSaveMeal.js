// Crea o edita según haya una comida existente
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mealService } from '../services/mealService'
import { useAuth } from '../../auth/hooks/useAuth'

export function useSaveMeal(existing) {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: (data) =>
      existing
        ? mealService.update(existing.id, data, user.id)
        : mealService.create(data, user.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals'] })
      // si se editó en el sitio, el calendario muestra los valores nuevos
      if (existing) queryClient.invalidateQueries({ queryKey: ['mealPlans'] })
    },
  })
}