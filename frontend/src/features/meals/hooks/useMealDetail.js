import { useQuery } from '@tanstack/react-query'
import { mealService } from '../services/mealService'
import { useAuth } from '../../auth/hooks/useAuth'

export function useMealDetail(id) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['meals', 'detail', id],
    queryFn: () => mealService.getDetail(id, user.id),
    enabled: !!id && !!user?.id,
    gcTime: 0, // cada vez que se abre, datos frescos
  })
}