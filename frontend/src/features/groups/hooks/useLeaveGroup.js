import { useMutation, useQueryClient } from '@tanstack/react-query'
import { groupService } from '../services/groupService'
import { useAuth } from '../../auth/hooks/useAuth'

export function useLeaveGroup() {
  const queryClient = useQueryClient()
  const { user, token, setSession } = useAuth()

  return useMutation({
    mutationFn: () => groupService.leave(user.id),
    onSuccess: (newGroup) => {
      // Al cambiar user.group.id, el planificador, la despensa y la lista (que llevan
      // el groupId en su clave) se recargan solos con el grupo nuevo
      setSession({ token, user: { ...user, group: newGroup } })
      queryClient.invalidateQueries({ queryKey: ['groupMembers'] })
      queryClient.invalidateQueries({ queryKey: ['inviteCode'] })
    },
    // Un 409 significa que ya eras la última persona: se refresca la lista de miembros
    // y el botón de salir desaparece
    onError: () => queryClient.invalidateQueries({ queryKey: ['groupMembers'] }),
  })
}