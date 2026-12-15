import { env } from '@/lib/env'
import { apiClient } from '@/services/api-client'
import { participants, storeParticipants } from '@/mocks/participants.mock'
import { registrations } from '@/mocks/registration.mock'
import { MOCK_USERS } from '@/mocks/fixtures/users'
import {
  participantInputSchema,
  type Participant,
  type ParticipantInput,
  type ParticipantRecommendationDetail,
} from '@/types/participant'

function scopedRows(institutionId: string) {
  if (!institutionId) throw new Error('Pengelolaan peserta belum tersedia.')
  return participants()
}

export const participantService = {
  available: true,
  async list(institutionId: string): Promise<Participant[]> {
    if (!env.useMock) {
      if (!institutionId) throw new Error('Pengelolaan peserta belum tersedia.')
      const { data } = await apiClient.get(`/institutions/${encodeURIComponent(institutionId)}/participants`)
      return (data?.data ?? []) as Participant[]
    }

    return scopedRows(institutionId)
      .filter((row) => row.institutionId === institutionId)
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
  },
  async save(institutionId: string, institutionName: string, input: ParticipantInput, id?: string): Promise<string> {
    const values = participantInputSchema.parse(input)

    if (!env.useMock) {
      if (!institutionId) throw new Error('Pengelolaan peserta belum tersedia.')
      const base = `/institutions/${encodeURIComponent(institutionId)}/participants`
      const payload = {
        name: values.name,
        email: values.email,
        academicProgramId: values.academicProgramId ? Number(values.academicProgramId) : null,
      }
      if (id) {
        const { data } = await apiClient.put(`${base}/${encodeURIComponent(id)}`, payload)
        return String(data?.data?.id ?? id)
      }
      const { data } = await apiClient.post(base, payload)
      return String(data?.data?.id ?? '')
    }

    const rows = scopedRows(institutionId)
    const existing = rows.find((row) => row.institutionId === institutionId && row.id === id)
    if (id && !existing) throw new Error('Peserta tidak ditemukan.')
    const reserved =
      MOCK_USERS.some((user) => user.role !== 'participant' && user.email === values.email) ||
      registrations().some((row) => row.status !== 'rejected' && row.email.toLowerCase() === values.email)
    if (reserved || rows.some((row) => row.id !== id && row.email === values.email)) {
      throw new Error('Email sudah digunakan.')
    }
    let savedId = id ?? ''
    if (existing) {
      Object.assign(existing, values)
      savedId = existing.id
    } else {
      savedId = crypto.randomUUID()
      rows.push({ ...values, id: savedId, institutionId, institutionName, active: true })
    }
    storeParticipants(rows)
    return savedId
  },
  async setActive(institutionId: string, id: string, active: boolean) {
    if (!env.useMock) {
      if (!institutionId) throw new Error('Pengelolaan peserta belum tersedia.')
      await apiClient.patch(
        `/institutions/${encodeURIComponent(institutionId)}/participants/${encodeURIComponent(id)}/status`,
        { active },
      )
      return
    }

    const rows = scopedRows(institutionId)
    const row = rows.find((item) => item.institutionId === institutionId && item.id === id)
    if (!row) throw new Error('Peserta tidak ditemukan.')
    row.active = active
    storeParticipants(rows)
  },
  async listRecommendations(institutionId: string, participantId: string): Promise<ParticipantRecommendationDetail[]> {
    if (!env.useMock) {
      if (!institutionId || !participantId) return []
      const { data } = await apiClient.get(
        `/institutions/${encodeURIComponent(institutionId)}/participants/${encodeURIComponent(participantId)}/recommendations`,
      )
      return (data?.data ?? []) as ParticipantRecommendationDetail[]
    }
    return []
  },
}
