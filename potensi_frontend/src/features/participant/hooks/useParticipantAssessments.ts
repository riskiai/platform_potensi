import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { assessmentService } from '@/services/academic-program.service'

export function useParticipantAssessments() {
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const available = !!institutionId
  const query = useQuery({
    queryKey: ['participant-assessments', institutionId],
    queryFn: () => assessmentService.listPublished(institutionId),
    enabled: available,
    retry: false,
    refetchOnMount: 'always',
  })
  const unavailable = 'Hubungi admin jika akunmu belum terhubung ke institusi.'
  return { available, query, unavailable }
}