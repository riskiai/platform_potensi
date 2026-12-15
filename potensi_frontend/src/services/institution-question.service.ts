import { apiClient } from '@/services/api-client'

export interface InstitutionQuestion {
  id: string
  code: string
  programId: string
  trackId: string
  trackName: string
  text: string
  weight: number
  source: 'custom' | 'template'
  sortOrder?: number
  updatedAt?: string
}

function basePath(institutionId: string, programId: string): string {
  return `/institutions/${encodeURIComponent(institutionId)}/programs/${encodeURIComponent(programId)}/question-bank`
}

export const institutionQuestionService = {
  async list(institutionId: string, programId: string): Promise<InstitutionQuestion[]> {
    const { data } = await apiClient.get(basePath(institutionId, programId))
    return (data?.data ?? []) as InstitutionQuestion[]
  },
  async create(
    institutionId: string,
    programId: string,
    payload: { trackId: number; text: string; weight: number },
  ): Promise<InstitutionQuestion> {
    const { data } = await apiClient.post(basePath(institutionId, programId), payload)
    return data?.data as InstitutionQuestion
  },
  async update(
    institutionId: string,
    programId: string,
    questionId: string,
    payload: { trackId: number; text: string; weight: number },
  ): Promise<InstitutionQuestion> {
    const { data } = await apiClient.put(
      `${basePath(institutionId, programId)}/${encodeURIComponent(questionId)}`,
      payload,
    )
    return data?.data as InstitutionQuestion
  },
  async remove(institutionId: string, programId: string, questionId: string): Promise<void> {
    await apiClient.delete(`${basePath(institutionId, programId)}/${encodeURIComponent(questionId)}`)
  },
  async reset(institutionId: string, programId: string): Promise<number> {
    const { data } = await apiClient.delete(basePath(institutionId, programId))
    return Number(data?.deletedCount ?? 0)
  },
  async importTemplate(
    institutionId: string,
    programId: string,
    payload: { templateId: number; mapping: Record<string, number | null>; mode: 'append' | 'replace' },
  ): Promise<{ importedCount: number; data: InstitutionQuestion[] }> {
    const { data } = await apiClient.post(`${basePath(institutionId, programId)}/import-template`, payload)
    return {
      importedCount: Number(data?.importedCount ?? 0),
      data: (data?.data ?? []) as InstitutionQuestion[],
    }
  },
}
