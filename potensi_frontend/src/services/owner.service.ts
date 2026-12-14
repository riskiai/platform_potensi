import { env } from '@/lib/env'
import { apiClient } from '@/services/api-client'
import { ownerMockService } from '@/mocks/owner.mock'
import type {
  BackendHealth,
  InstitutionRequest,
  InstitutionRequestDecision,
  InstitutionRequestReviewResult,
  Tenant,
  TenantAdminInput,
  TenantInput,
} from '@/types/owner'
import type { RegistrationTimelineItem } from '@/types/registration'

export interface OwnerService {
  listTenants(): Promise<Tenant[]>
  getTenant(id: string): Promise<Tenant>
  createTenant(payload: TenantInput): Promise<Tenant>
  updateTenant(id: string, payload: TenantInput): Promise<Tenant>
  createTenantAdmin(id: string, payload: TenantAdminInput): Promise<void>
  setTenantStatus?(id: string, status: Tenant['status']): Promise<Tenant>
  listRequests(): Promise<InstitutionRequest[]>
  reviewRequest(id: string, decision: InstitutionRequestDecision): Promise<InstitutionRequestReviewResult | void>
  getHealth(): Promise<BackendHealth>
}

const ownerHttpService: OwnerService = {
  async listTenants() {
    const { data } = await apiClient.get('/tenants')
    const body = data?.data?.tenants
    if (!Array.isArray(body)) throw new Error('Format respons /tenants tidak sesuai kontrak backend.')
    return body.map(adaptTenant)
  },
  async getTenant(id) {
    const tenants = await this.listTenants()
    const tenant = tenants.find((item) => item.id === id)
    if (!tenant) throw new Error('Institusi tidak ditemukan atau tidak dapat diakses.')
    return tenant
  },
  async createTenant(payload) {
    const { data } = await apiClient.post('/tenants', payload)
    return adaptTenant(data?.data)
  },
  async updateTenant(id, payload) {
    const { data } = await apiClient.put(`/tenants/${encodeURIComponent(id)}`, payload)
    return adaptTenant(data?.data)
  },
  async setTenantStatus(id, status) {
    const { data } = await apiClient.patch(`/tenants/${encodeURIComponent(id)}/status`, { status })
    return adaptTenant(data?.data)
  },
  async createTenantAdmin(id, payload) {
    await apiClient.post(`/tenants/${encodeURIComponent(id)}/admins`, payload)
  },
  async listRequests() {
    const { data } = await apiClient.get('/institution-requests')
    const body = data?.data
    if (!Array.isArray(body)) throw new Error('Format respons /institution-requests tidak sesuai kontrak backend.')
    return body.map(adaptRequest)
  },
  async reviewRequest(id, decision) {
    const { data } = await apiClient.post(`/institution-requests/${encodeURIComponent(id)}/review`, decision)
    return {
      status: data?.data?.status ?? decision.status,
      emailSent: typeof data?.data?.emailSent === 'boolean' ? data.data.emailSent : undefined,
    }
  },
  async getHealth() {
    const { data } = await apiClient.get('/ping')
    return {
      status: String(data?.status ?? 'unknown'),
      message: String(data?.message ?? 'Respons health check diterima.'),
      ...(data?.php_version ? { phpVersion: String(data.php_version) } : {}),
    }
  },
}

function adaptRequest(raw: unknown): InstitutionRequest {
  if (!raw || typeof raw !== 'object') throw new Error('Data permintaan institusi dari backend tidak valid.')
  const item = raw as Record<string, unknown>
  const registrationNumber = String(item.registrationNumber ?? item.id ?? '')
  if (!registrationNumber || typeof item.institutionName !== 'string') {
    throw new Error('Data permintaan institusi tidak lengkap.')
  }
  const rawStatus = item.status
  const status: InstitutionRequest['status'] =
    rawStatus === 'approved' || rawStatus === 'rejected' || rawStatus === 'in_review' ? rawStatus : 'pending'
  return {
    id: String(item.id ?? registrationNumber),
    registrationNumber,
    institutionName: item.institutionName,
    contactName: typeof item.contactName === 'string' ? item.contactName : undefined,
    position: typeof item.position === 'string' ? item.position : undefined,
    institutionType: typeof item.institutionType === 'string' ? item.institutionType : '—',
    email: typeof item.email === 'string' ? item.email : '',
    phone: typeof item.phone === 'string' ? item.phone : '—',
    city: typeof item.city === 'string' ? item.city : '—',
    province: typeof item.province === 'string' ? item.province : '—',
    submittedAt: typeof item.submittedAt === 'string' ? item.submittedAt : new Date().toISOString(),
    status,
    note: typeof item.note === 'string' ? item.note : undefined,
    timeline: Array.isArray(item.timeline) ? (item.timeline as RegistrationTimelineItem[]) : [],
  }
}

function adaptTenant(raw: unknown): Tenant {
  if (!raw || typeof raw !== 'object') throw new Error('Data institusi dari backend tidak valid.')
  const item = raw as Record<string, unknown>
  if (item.id === undefined || typeof item.name !== 'string') throw new Error('Data institusi tidak memiliki id atau nama.')
  const type = item.type === 'internal' ? 'internal' : 'external'
  const status = item.status === 'inactive' ? 'inactive' : 'active'
  return {
    id: String(item.id),
    name: item.name,
    phone: typeof item.phone === 'string' ? item.phone : null,
    type,
    status,
    createdAt: typeof item.created_at === 'string' ? item.created_at : null,
  }
}

export const ownerService: OwnerService = env.useMock ? ownerMockService : ownerHttpService
