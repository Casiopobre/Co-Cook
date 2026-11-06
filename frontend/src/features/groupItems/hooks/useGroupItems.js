import { useQuery } from '@tanstack/react-query'
import { groupItemService } from '../services/groupItemService'
import { useGroupId } from '../../auth/hooks/useGroupId'

export function useGroupItems(kind) {
  const groupId = useGroupId()
  return useQuery({
    // el groupId en la clave evita mezclar cachés si cambias de grupo
    queryKey: ['groupItems', kind, groupId],
    queryFn: () => groupItemService.list(kind, groupId),
    enabled: !!groupId,
  })
}