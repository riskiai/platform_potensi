import { z } from 'zod'
import type { RecommendationNarrativePayload } from '@/services/master-ml.service'

export const participantInputSchema = z.object({
  name: z.string().trim().min(1, 'Masukkan nama peserta.').max(120, 'Maksimal 120 karakter.'),
  email: z.string().trim().email('Masukkan email yang valid.').toLowerCase(),
  academicProgramId: z.string().trim().nullable().optional(),
})

export interface ParticipantLatestRecommendation {
  assessmentId: string
  assessmentName: string
  submittedAt: string
  recommendedTrack: string | null
  confidencePercent: number
}

export interface ParticipantRecommendationDetail {
  id: string
  assessmentId: string
  assessmentName: string
  submittedAt: string
  answeredCount: number
  totalQuestions: number
  recommendedTrack: string | null
  confidencePercent: number
  algorithm?: string
  modelCode?: string | null
  scores: Array<{
    trackName: string
    cosine: number
    percent: number
  }>
  narrative?: RecommendationNarrativePayload | null
}

export const participantSchema = participantInputSchema.extend({
  id: z.string(),
  institutionId: z.string(),
  institutionName: z.string(),
  active: z.boolean(),
  academicProgramName: z.string().nullable().optional(),
})

export type ParticipantInput = z.infer<typeof participantInputSchema>
export type Participant = z.infer<typeof participantSchema> & {
  latestRecommendation?: ParticipantLatestRecommendation | null
}
