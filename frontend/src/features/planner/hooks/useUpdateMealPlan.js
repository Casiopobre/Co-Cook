import { useMutation, useQueryClient } from '@tanstack/react-query'
import { plannerService } from '../services/plannerService'
import { useGroupId } from '../../auth/hooks/useGroupId'

export function useUpdateMealPlan() {
  const queryClient = useQueryClient()
  const groupId = useGroupId()

  return useMutation({
    mutationFn: ({ id, ...changes }) => plannerService.update(groupId, id, changes),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['mealPlans'] })
      // cocinar cambia la despensa, y con ella lo que falta por comprar
      queryClient.invalidateQueries({ queryKey: ['groupItems'] })
    },
  })
}