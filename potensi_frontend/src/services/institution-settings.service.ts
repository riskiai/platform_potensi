import { env } from '@/lib/env'
import { apiClient } from '@/services/api-client'
import { registrations } from '@/mocks/registration.mock'
import { institutionSettingsSchema, type InstitutionSettings } from '@/types/institution-settings'

function storageKey(institutionId: string) {
  if (!institutionId) throw new Error('Pengaturan institusi belum tersedia.')
  return 'potensi.mock.institution-settings.' + institutionId
}

export const institutionSettingsService = {
  available: true,
  async get(institutionId: string): Promise<InstitutionSettings> {
    if (!env.useMock) {
      if (!institutionId) throw new Error('Pengaturan institusi belum tersedia.')
      const { data } = await apiClient.get(`/institutions/${encodeURIComponent(institutionId)}/settings`)
      return institutionSettingsSchema.parse(data?.data ?? { email: '', phone: '', website: '' })
    }

    const stored = localStorage.getItem(storageKey(institutionId))
    if (stored !== null) return institutionSettingsSchema.parse(JSON.parse(stored))

    const approved = registrations().find(item => item.registrationNumber === institutionId && item.status === 'approved')
    const institution = approved?.details?.institution
    return {
      email: institution?.email ?? '',
      phone: institution?.phone ?? '',
      website: institution?.website ?? '',
    }
  },
  async save(institutionId: string, input: InstitutionSettings): Promise<InstitutionSettings> {
    const settings = institutionSettingsSchema.parse(input)

    if (!env.useMock) {
      if (!institutionId) throw new Error('Pengaturan institusi belum tersedia.')
      const { data } = await apiClient.put(`/institutions/${encodeURIComponent(institutionId)}/settings`, settings)
      return institutionSettingsSchema.parse(data?.data ?? settings)
    }

    const key = storageKey(institutionId)
    localStorage.setItem(key, JSON.stringify(settings))
    return settings
  },
}