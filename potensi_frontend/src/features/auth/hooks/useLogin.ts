import { useMutation } from '@tanstack/react-query'
import { authService } from '@/services/auth.service'
import type { ApiError } from '@/types/api'
import type { AuthSession, LoginPayload } from '@/types/auth'
import { useAuth } from './useAuth'

export function useLogin() {
  const { signIn } = useAuth()

  return useMutation<AuthSession, ApiError, LoginPayload>({
    mutationFn: authService.login,
    onSuccess(session, payload) {
      signIn(session, payload.remember)
    },
  })
}
