import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { env } from '@/lib/env'
import { assessmentService } from '@/services/academic-program.service'

export function useParticipantAssessments() {
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const available = env.useMock && !!institutionId
  const query = useQuery({
    queryKey: ['participant-assessments', institutionId],
    queryFn: () => assessmentService.listPublished(institutionId),
    enabled: available,
    retry: false,
    refetchOnMount: 'always',
  })
  const unavailable = env.useMock
    ? 'Hubungi admin jika akunmu belum terhubung ke institusi.'
    : 'Daftar asesmen menunggu integrasi API peserta.'
  return { available, query, unavailable }
}
