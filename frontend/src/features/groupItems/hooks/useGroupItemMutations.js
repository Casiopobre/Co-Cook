import { useMutation, useQueryClient } from '@tanstack/react-query'
import { groupItemService } from '../services/groupItemService'
import { useGroupId } from '../../auth/hooks/useGroupId'

export function useAddGroupItem(kind) {
  const queryClient = useQueryClient()
  const groupId = useGroupId()
  return useMutation({
    mutationFn: (data) => groupItemService.add(kind, groupId, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['groupItems', kind] }),
  })
}

export function useUpdateGroupItem(kind) {
  const queryClient = useQueryClient()
  const groupId = useGroupId()
  return useMutation({
    mutationFn: ({ id, quantityGrams }) =>
      groupItemService.update(kind, groupId, id, quantityGrams),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['groupItems', kind] }),
  })
}

export function useRemoveGroupItem(kind) {
  const queryClient = useQueryClient()
  const groupId = useGroupId()
  return useMutation({
    mutationFn: (id) => groupItemService.remove(kind, groupId, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['groupItems', kind] }),
  })
}

export function usePurchase() {
  const queryClient = useQueryClient()
  const groupId = useGroupId()
  return useMutation({
    mutationFn: (itemIds) => groupItemService.purchase(groupId, itemIds),
    // Afecta a las dos listas
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['groupItems'] }),
  })
}