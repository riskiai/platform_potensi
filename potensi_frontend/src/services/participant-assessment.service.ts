import { z } from 'zod'
import { env } from '@/lib/env'
import { apiClient } from '@/services/api-client'
import { assessmentService } from '@/services/academic-program.service'
import type { RecommendationPayload } from '@/services/master-ml.service'
import type { AssessmentDefinition } from '@/types/assessment-definition'

const answerSchema = z.object({
  text: z.string(),
  score: z.number().int().min(1).max(5),
  code: z.string().optional(),
  trackName: z.string().optional(),
  weight: z.number().optional(),
})
export type AttemptAnswer = z.infer<typeof answerSchema>

export interface AttemptQuestionItem {
  id: string
  code?: string
  trackName?: string
  text: string
  weight?: number
}

export interface LoadedAttemptAssessment {
  id: string
  programId?: string
  programName?: string
  name: string
  instructions: string
  status: 'draft' | 'published'
  questions: AttemptQuestionItem[]
}

export interface LoadedAttempt {
  assessment: LoadedAttemptAssessment
  answers: Record<string, AttemptAnswer>
  submittedAt?: string
  recommendation?: RecommendationPayload | null
}

export interface AssessmentResultDetail {
  assessmentId?: string
  assessmentName: string
  submittedAt: string
  answers: Array<{
    id: string
    code?: string
    trackName?: string
    text: string
    weight?: number
    score: number
  }>
  recommendation?: RecommendationPayload | null
}

export interface AssessmentHistoryItem {
  assessmentId: string
  assessmentName: string
  submittedAt: string
  answerCount: number
  recommendation?: RecommendationPayload | null
}

const attemptSchema = z.object({
  answers: z.record(z.string(), answerSchema),
  submittedAt: z.iso.datetime().optional(),
  assessmentName: z.string().optional(),
})

interface Scope {
  institutionId: string
  participantId: string
  assessmentId: string
}

const attemptPrefix = 'potensi.mock.attempt:'

function attemptKey(scope: Scope) {
  return attemptPrefix + JSON.stringify([scope.institutionId, scope.participantId, scope.assessmentId])
}

function readAttempt(scope: Scope) {
  return attemptSchema.parse(JSON.parse(localStorage.getItem(attemptKey(scope)) ?? '{"answers":{}}'))
}

function adaptLoadedAttempt(payload: Record<string, unknown>): LoadedAttempt {
  return {
    assessment: payload.assessment as LoadedAttemptAssessment,
    answers: (payload.answers ?? {}) as Record<string, AttemptAnswer>,
    submittedAt: typeof payload.submittedAt === 'string' ? payload.submittedAt : undefined,
    recommendation: (payload.recommendation ?? null) as RecommendationPayload | null,
  }
}

async function load(scope: Scope): Promise<LoadedAttempt | null> {
  if (!env.useMock) {
    if (!scope.institutionId || !scope.assessmentId) return null
    const { data } = await apiClient.get(
      `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/attempt`,
    )
    const payload = data?.data
    if (!payload) return null
    return adaptLoadedAttempt(payload)
  }

  const assessment = await assessmentService.getPublished(scope.institutionId, scope.assessmentId)
  if (!assessment) return null

  const attempt = readAttempt(scope)
  const answers = attempt.submittedAt
    ? attempt.answers
    : Object.fromEntries(
        assessment.questions.flatMap((question) => {
          const answer = attempt.answers[question.id]
          return answer?.text === question.text ? [[question.id, answer]] : []
        }),
      )
  return {
    assessment: assessment as AssessmentDefinition,
    answers,
    submittedAt: attempt.submittedAt,
  }
}

async function loadRequired(scope: Scope) {
  const data = await load(scope)
  if (!data) throw new Error('Asesmen sudah tidak tersedia.')
  return data
}

export const participantAssessmentService = {
  load,
  async getResult(scope: Scope): Promise<AssessmentResultDetail | null> {
    if (!env.useMock) {
      if (!scope.institutionId || !scope.assessmentId) throw new Error('Hasil asesmen belum tersedia.')
      const { data } = await apiClient.get(
        `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/result`,
      )
      return (data?.data ?? null) as AssessmentResultDetail | null
    }

    if (!scope.institutionId || !scope.participantId) throw new Error('Hasil asesmen belum tersedia.')
    const attempt = readAttempt(scope)
    if (!attempt.submittedAt) return null

    const names = attempt.assessmentName
      ? null
      : await assessmentService.findNames(scope.institutionId, [scope.assessmentId])
    return {
      assessmentId: scope.assessmentId,
      assessmentName: attempt.assessmentName ?? names?.get(scope.assessmentId) ?? 'Asesmen sebelumnya',
      submittedAt: attempt.submittedAt,
      answers: Object.entries(attempt.answers).map(([id, answer]) => ({ id, ...answer })),
    }
  },
  async listHistory(institutionId: string, participantId: string): Promise<AssessmentHistoryItem[]> {
    if (!env.useMock) {
      if (!institutionId) throw new Error('Riwayat asesmen belum tersedia.')
      const { data } = await apiClient.get(
        `/institutions/${encodeURIComponent(institutionId)}/attempts/history`,
      )
      return (data?.data ?? []) as AssessmentHistoryItem[]
    }

    if (!institutionId || !participantId) throw new Error('Riwayat asesmen belum tersedia.')
    const prefix = attemptPrefix + JSON.stringify([institutionId, participantId]).slice(0, -1) + ','
    const submissions = Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .flatMap((key) => {
        const scope = z.tuple([z.string(), z.string(), z.string()]).parse(JSON.parse(key.slice(attemptPrefix.length)))
        const attempt = attemptSchema.parse(JSON.parse(localStorage.getItem(key) ?? '{"answers":{}}'))
        if (!attempt.submittedAt) return []
        return [
          {
            assessmentId: scope[2],
            assessmentName: attempt.assessmentName,
            submittedAt: attempt.submittedAt,
            answerCount: Object.keys(attempt.answers).length,
          },
        ]
      })
    const legacyIds = submissions.filter((item) => !item.assessmentName).map((item) => item.assessmentId)
    const legacyNames = legacyIds.length
      ? await assessmentService.findNames(institutionId, legacyIds)
      : new Map<string, string>()
    return submissions
      .map((item) => ({
        ...item,
        assessmentName: item.assessmentName ?? legacyNames.get(item.assessmentId) ?? 'Asesmen sebelumnya',
      }))
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  },
  async save(scope: Scope, questionId: string, text: string, score: number): Promise<LoadedAttempt> {
    if (!env.useMock) {
      const { data } = await apiClient.put(
        `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/attempt/answers`,
        { questionId, text, score },
      )
      return adaptLoadedAttempt(data?.data ?? {})
    }

    const data = await loadRequired(scope)
    const current = readAttempt(scope)
    if (current.submittedAt) throw new Error('Jawaban sudah dikirim.')
    const question = data.assessment.questions.find((item) => item.id === questionId)
    if (!question || question.text !== text) throw new Error('Pertanyaan berubah. Muat ulang asesmen.')

    const answers = { ...current.answers, [questionId]: answerSchema.parse({ text, score }) }
    localStorage.setItem(attemptKey(scope), JSON.stringify({ answers }))
    return { ...data, answers: { ...data.answers, [questionId]: answers[questionId]! } }
  },
  async submit(scope: Scope, answersMap?: Record<string, number>): Promise<LoadedAttempt> {
    if (!env.useMock) {
      const { data } = await apiClient.post(
        `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/attempt/submit`,
        answersMap ? { answers: answersMap } : {},
      )
      return adaptLoadedAttempt(data?.data ?? {})
    }

    const data = await loadRequired(scope)
    const current = readAttempt(scope)
    if (current.submittedAt) return { ...data, ...current }
    const questions = data.assessment.questions
    if (!questions.length || questions.some((question) => current.answers[question.id]?.text !== question.text)) {
      throw new Error('Jawab semua pertanyaan yang tersedia sebelum mengirim.')
    }

    const answers = Object.fromEntries(questions.map((question) => [question.id, current.answers[question.id]!]))
    const submittedAt = new Date().toISOString()
    localStorage.setItem(
      attemptKey(scope),
      JSON.stringify({ answers, submittedAt, assessmentName: data.assessment.name }),
    )
    return { ...data, answers, submittedAt }
  },
}
