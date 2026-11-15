import { useQuery } from '@tanstack/react-query'
import { groupItemService } from '../services/groupItemService'
import { useGroupId } from '../../auth/hooks/useGroupId'

export function useShoppingSuggestions(range, enabled) {
  const groupId = useGroupId()
  return useQuery({
    // empieza por 'groupItems': cualquier cambio en las listas o en la despensa la recarga
    queryKey: ['groupItems', 'suggestions', groupId, range.from, range.to],
    queryFn: () => groupItemService.suggestions(groupId, range),
    enabled: enabled && !!groupId,
  })
}