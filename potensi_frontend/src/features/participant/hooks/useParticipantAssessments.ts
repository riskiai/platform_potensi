import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { assessmentService, type PublishedAssessmentSummary } from '@/services/academic-program.service'
import {
  participantAssessmentService,
  type AssessmentHistoryItem,
} from '@/services/participant-assessment.service'

const EMPTY_PUBLISHED: PublishedAssessmentSummary[] = []
const EMPTY_HISTORY: AssessmentHistoryItem[] = []

export function useParticipantAssessments() {
  const { user } = useAuth()
  const client = useQueryClient()
  const institutionId = user?.institutionId ?? ''
  const participantId = user?.id ?? ''
  const available = !!institutionId && !!participantId

  const assessmentsKey = ['participant-assessments', institutionId]
  const historyKey = ['participant-history', institutionId, participantId]

  const query = useQuery({
    queryKey: assessmentsKey,
    queryFn: () => assessmentService.listPublished(institutionId),
    enabled: available,
    retry: false,
    refetchOnMount: 'always',
  })

  const historyQuery = useQuery({
    queryKey: historyKey,
    queryFn: () => participantAssessmentService.listHistory(institutionId, participantId),
    enabled: available,
    retry: false,
    refetchOnMount: 'always',
  })

  const refreshAll = useCallback(async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['participant-assessments', institutionId] }),
      client.invalidateQueries({ queryKey: ['participant-history', institutionId, participantId] }),
    ])
  }, [client, institutionId, participantId])

  const assessments = query.data ?? EMPTY_PUBLISHED
  const history = historyQuery.data ?? EMPTY_HISTORY
  const participantProgramName = user?.academicProgramName ?? assessments[0]?.programName ?? ''
  const unavailable = 'Hubungi admin jika akunmu belum terhubung ke institusi.'

  return {
    available,
    institutionId,
    participantId,
    query,
    historyQuery,
    assessments,
    history,
    participantProgramName,
    refreshAll,
    unavailable,
  }
}
