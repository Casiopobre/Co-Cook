import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mealService } from '../services/mealService'
import { useAuth } from '../../auth/hooks/useAuth'

export function useDeleteMeal() {
  const queryClient = useQueryClient()
  const { user } = useAuth()

  return useMutation({
    mutationFn: (id) => mealService.delete(id, user.id),
    // También si falla: un 404 significa que ya no existe, y la lista debe reflejarlo
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['meals'] }),
  })
}