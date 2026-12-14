import { env } from '@/lib/env'
import { apiClient } from '@/services/api-client'
import { z } from 'zod'
import { assessmentService } from '@/services/academic-program.service'
import type { AssessmentDefinition } from '@/types/assessment-definition'

const answerSchema = z.object({ text: z.string(), score: z.number().int().min(1).max(5) })
type AttemptAnswer = z.infer<typeof answerSchema>

interface RecommendationScore {
  track: string
  similarity: number
  percentage: number
}

interface RecommendationPayload {
  algorithm?: string
  recommendedTrack?: string | null
  matchPercentage?: number
  scores?: RecommendationScore[]
}

export interface LoadedAttempt {
  assessment: AssessmentDefinition
  answers: Record<string, AttemptAnswer>
  submittedAt?: string
}

export interface AssessmentResultDetail {
  assessmentName: string
  submittedAt: string
  answers: Array<{ id: string; text: string; score: number }>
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

async function load(scope: Scope): Promise<LoadedAttempt | null> {
  if (!env.useMock) {
    if (!scope.institutionId || !scope.assessmentId) return null
    const { data } = await apiClient.get(
      `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/attempt`
    )
    const payload = data?.data
    if (!payload) return null
    return {
      assessment: payload.assessment as AssessmentDefinition,
      answers: (payload.answers ?? {}) as Record<string, AttemptAnswer>,
      submittedAt: payload.submittedAt ?? undefined,
    }
  }

  const assessment = await assessmentService.getPublished(scope.institutionId, scope.assessmentId)
  if (!assessment) return null

  const attempt = readAttempt(scope)
  const answers = attempt.submittedAt ? attempt.answers : Object.fromEntries(assessment.questions.flatMap(question => {
    const answer = attempt.answers[question.id]
    return answer?.text === question.text ? [[question.id, answer]] : []
  }))
  return { assessment, answers, submittedAt: attempt.submittedAt }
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
        `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/result`
      )
      return (data?.data ?? null) as AssessmentResultDetail | null
    }

    if (!scope.institutionId || !scope.participantId) throw new Error('Hasil asesmen belum tersedia.')
    const attempt = readAttempt(scope)
    if (!attempt.submittedAt) return null

    const names = attempt.assessmentName ? null : await assessmentService.findNames(scope.institutionId, [scope.assessmentId])
    return {
      assessmentName: attempt.assessmentName ?? names?.get(scope.assessmentId) ?? 'Asesmen sebelumnya',
      submittedAt: attempt.submittedAt,
      answers: Object.entries(attempt.answers).map(([id, answer]) => ({ id, ...answer })),
    }
  },
  async listHistory(institutionId: string, participantId: string): Promise<AssessmentHistoryItem[]> {
    if (!env.useMock) {
      if (!institutionId) throw new Error('Riwayat asesmen belum tersedia.')
      const { data } = await apiClient.get(
        `/institutions/${encodeURIComponent(institutionId)}/attempts/history`
      )
      return (data?.data ?? []) as AssessmentHistoryItem[]
    }

    if (!institutionId || !participantId) throw new Error('Riwayat asesmen belum tersedia.')
    const prefix = attemptPrefix + JSON.stringify([institutionId, participantId]).slice(0, -1) + ','
    const submissions = Object.keys(localStorage).filter(key => key.startsWith(prefix)).flatMap(key => {
      const scope = z.tuple([z.string(), z.string(), z.string()]).parse(JSON.parse(key.slice(attemptPrefix.length)))
      const attempt = attemptSchema.parse(JSON.parse(localStorage.getItem(key) ?? '{"answers":{}}'))
      if (!attempt.submittedAt) return []
      return [{
        assessmentId: scope[2],
        assessmentName: attempt.assessmentName,
        submittedAt: attempt.submittedAt,
        answerCount: Object.keys(attempt.answers).length,
      }]
    })
    const legacyIds = submissions.filter(item => !item.assessmentName).map(item => item.assessmentId)
    const legacyNames = legacyIds.length ? await assessmentService.findNames(institutionId, legacyIds) : new Map<string, string>()
    return submissions.map(item => ({
      ...item,
      assessmentName: item.assessmentName ?? legacyNames.get(item.assessmentId) ?? 'Asesmen sebelumnya',
    })).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
  },
  async save(scope: Scope, questionId: string, text: string, score: number): Promise<LoadedAttempt> {
    if (!env.useMock) {
      const { data } = await apiClient.put(
        `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/attempt/answers`,
        { questionId, text, score }
      )
      const payload = data?.data
      return {
        assessment: payload.assessment as AssessmentDefinition,
        answers: (payload.answers ?? {}) as Record<string, AttemptAnswer>,
        submittedAt: payload.submittedAt ?? undefined,
      }
    }

    const data = await loadRequired(scope)
    const current = readAttempt(scope)
    if (current.submittedAt) throw new Error('Jawaban sudah dikirim.')
    const question = data.assessment.questions.find(item => item.id === questionId)
    if (!question || question.text !== text) throw new Error('Pertanyaan berubah. Muat ulang asesmen.')

    const answers = { ...current.answers, [questionId]: answerSchema.parse({ text, score }) }
    localStorage.setItem(attemptKey(scope), JSON.stringify({ answers }))
    return { ...data, answers: { ...data.answers, [questionId]: answers[questionId]! } }
  },
  async submit(scope: Scope): Promise<LoadedAttempt> {
    if (!env.useMock) {
      const { data } = await apiClient.post(
        `/institutions/${encodeURIComponent(scope.institutionId)}/assessments/${encodeURIComponent(scope.assessmentId)}/attempt/submit`
      )
      const payload = data?.data
      return {
        assessment: payload.assessment as AssessmentDefinition,
        answers: (payload.answers ?? {}) as Record<string, AttemptAnswer>,
        submittedAt: payload.submittedAt ?? undefined,
      }
    }

    const data = await loadRequired(scope)
    const current = readAttempt(scope)
    if (current.submittedAt) return { ...data, ...current }
    const questions = data.assessment.questions
    if (!questions.length || questions.some(question => current.answers[question.id]?.text !== question.text)) {
      throw new Error('Jawab semua pertanyaan yang tersedia sebelum mengirim.')
    }

    const answers = Object.fromEntries(questions.map(question => [question.id, current.answers[question.id]!]))
    const submittedAt = new Date().toISOString()
    localStorage.setItem(attemptKey(scope), JSON.stringify({ answers, submittedAt, assessmentName: data.assessment.name }))
    return { ...data, answers, submittedAt }
  },
}