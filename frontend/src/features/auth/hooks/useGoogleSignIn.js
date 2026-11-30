import { useMutation } from '@tanstack/react-query'
import { authService } from '../services/authService'
import { useAuth } from './useAuth'

export function useGoogleSignIn() {
  const { setSession } = useAuth()
  return useMutation({
    mutationFn: (idToken) => authService.google(idToken),
    onSuccess: (data) => setSession(data),
  })
}