import { useMutation, useQueryClient } from '@tanstack/react-query'
import { plannerService } from '../services/plannerService'
import { useGroupId } from '../../auth/hooks/useGroupId'

export function useRemoveMealPlan() {
  const queryClient = useQueryClient()
  const groupId = useGroupId()

  return useMutation({
    mutationFn: (id) => plannerService.remove(groupId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mealPlans'] }),
  })
}