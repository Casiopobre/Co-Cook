import { useMutation, useQueryClient } from '@tanstack/react-query'
import { plannerService } from '../services/plannerService'
import { useGroupId } from '../../auth/hooks/useGroupId'

export function useUpdateMealPlan() {
  const queryClient = useQueryClient()
  const groupId = useGroupId()

  return useMutation({
    mutationFn: ({ id, quantityGrams }) => plannerService.update(groupId, id, quantityGrams),
    // También si falla: un 404 significa que alguien la quitó, y el calendario debe reflejarlo
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['mealPlans'] }),
  })
}