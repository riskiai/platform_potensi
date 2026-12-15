import { apiClient } from '@/services/api-client'

export const LIKERT_SCALE = [
  { value: 1, label: 'Sangat Tidak Tertarik' },
  { value: 2, label: 'Tidak Tertarik' },
  { value: 3, label: 'Netral' },
  { value: 4, label: 'Tertarik' },
  { value: 5, label: 'Sangat Tertarik' },
] as const

export interface MasterTrack {
  key: string
  category: string
  profileName: string
}

export interface MasterTemplateQuestion {
  id: string
  code: string
  category: string
  text: string
  weight: number
  sortOrder?: number
}

export interface TargetProfileJson {
  name: string
  vector: number[]
}

export interface MasterQuestionTemplate {
  id: string
  programName: string
  title: string
  description: string
  tracks: MasterTrack[]
  questions: MasterTemplateQuestion[]
  target_profiles?: Record<string, TargetProfileJson>
  updatedAt?: string
}

export type SimilarityFormula = 'weighted_cosine' | 'standard_cosine'

export interface MasterModelConfig {
  id: string
  code: string
  name: string
  algorithm: string
  formula: SimilarityFormula
  useWeights: boolean
  scaleMin: number
  scaleMax: number
  minConfidenceGap: number
  description: string
  active: boolean
  updatedAt?: string
}

export interface RecommendationScoreItem {
  key?: string
  track: string
  category?: string
  similarity: number
  percentage: number
}

export interface RecommendationNarrativePayload {
  summary: string
  guidance: string
  isBalanced: boolean
}

export interface RecommendationPayload {
  algorithm?: string
  modelCode?: string | null
  useWeights?: boolean
  recommendedTrack?: string | null
  matchPercentage?: number
  scores?: RecommendationScoreItem[]
  narrative?: RecommendationNarrativePayload | null
}

export interface SimulationResponse {
  templateId: string
  programName: string
  questionCount: number
  recommendation: RecommendationPayload
}

export const questionTemplateService = {
  async list(): Promise<MasterQuestionTemplate[]> {
    const { data } = await apiClient.get('/question-templates')
    return (data?.data ?? []) as MasterQuestionTemplate[]
  },
  async create(payload: {
    programName: string
    title?: string
    description?: string
    tracks: Array<{ category: string; profileName?: string; key?: string }>
  }): Promise<MasterQuestionTemplate> {
    const { data } = await apiClient.post('/owner/question-templates', payload)
    return data?.data as MasterQuestionTemplate
  },
  async update(
    id: string,
    payload: {
      programName: string
      title?: string
      description?: string
      tracks: Array<{ category: string; profileName?: string; key?: string }>
    },
  ): Promise<MasterQuestionTemplate> {
    const { data } = await apiClient.put(`/owner/question-templates/${encodeURIComponent(id)}`, payload)
    return data?.data as MasterQuestionTemplate
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/owner/question-templates/${encodeURIComponent(id)}`)
  },
  async createQuestion(
    templateId: string,
    payload: { category: string; text: string; weight: number },
  ): Promise<MasterTemplateQuestion> {
    const { data } = await apiClient.post(
      `/owner/question-templates/${encodeURIComponent(templateId)}/questions`,
      payload,
    )
    return data?.data as MasterTemplateQuestion
  },
  async updateQuestion(
    templateId: string,
    questionId: string,
    payload: { category: string; text: string; weight: number },
  ): Promise<MasterTemplateQuestion> {
    const { data } = await apiClient.put(
      `/owner/question-templates/${encodeURIComponent(templateId)}/questions/${encodeURIComponent(questionId)}`,
      payload,
    )
    return data?.data as MasterTemplateQuestion
  },
  async removeQuestion(templateId: string, questionId: string): Promise<void> {
    await apiClient.delete(
      `/owner/question-templates/${encodeURIComponent(templateId)}/questions/${encodeURIComponent(questionId)}`,
    )
  },
}

export const recommendationModelService = {
  async list(): Promise<MasterModelConfig[]> {
    const { data } = await apiClient.get('/owner/models')
    return (data?.data ?? []) as MasterModelConfig[]
  },
  async create(payload: {
    name: string
    code: string
    formula: SimilarityFormula
    minConfidenceGap: number
    description?: string
  }): Promise<MasterModelConfig> {
    const { data } = await apiClient.post('/owner/models', payload)
    return data?.data as MasterModelConfig
  },
  async update(
    id: string,
    payload: {
      name: string
      code: string
      formula: SimilarityFormula
      minConfidenceGap: number
      description?: string
    },
  ): Promise<MasterModelConfig> {
    const { data } = await apiClient.put(`/owner/models/${encodeURIComponent(id)}`, payload)
    return data?.data as MasterModelConfig
  },
  async setStatus(id: string, active: boolean): Promise<MasterModelConfig[]> {
    const { data } = await apiClient.patch(`/owner/models/${encodeURIComponent(id)}/status`, { active })
    return (data?.models ?? []) as MasterModelConfig[]
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(`/owner/models/${encodeURIComponent(id)}`)
  },
  async simulate(payload: {
    templateId: number
    modelId?: number
    presetCategory?: string
    answers?: Record<string, number>
  }): Promise<SimulationResponse> {
    const { data } = await apiClient.post('/owner/models/simulate', payload)
    return data?.data as SimulationResponse
  },
}
