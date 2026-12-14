import { FALLBACK_PROVINCES, type RegionOption } from '@/constants/indonesia'

const REGION_API_BASE = 'https://www.emsifa.com/api-wilayah-indonesia/v2'
const FETCH_TIMEOUT_MS = 8_000

const KEYWORD_BY_ID = new Map(FALLBACK_PROVINCES.map((p) => [p.id, p.keywords]))

interface RawRegionResponse {
  data?: Array<{ id?: string | number; name?: string }>
}

async function fetchRegions(url: string): Promise<RegionOption[]> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const json = (await res.json()) as RawRegionResponse | Array<{ id?: string | number; name?: string }>
    const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : []

    return rows
      .filter((item): item is { id: string | number; name: string } => item.id !== undefined && typeof item.name === 'string' && item.name.trim() !== '')
      .map((item) => {
        const id = String(item.id)
        const keywords = KEYWORD_BY_ID.get(id)
        return {
          id,
          name: item.name.trim(),
          ...(keywords ? { keywords } : {}),
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
  } finally {
    window.clearTimeout(timer)
  }
}

export const regionService = {
  async listProvinces(): Promise<RegionOption[]> {
    try {
      const list = await fetchRegions(`${REGION_API_BASE}/provinces.json`)
      return list.length > 0 ? list : [...FALLBACK_PROVINCES]
    } catch {
      return [...FALLBACK_PROVINCES]
    }
  },

  async listRegencies(provinceId: string): Promise<RegionOption[]> {
    if (!provinceId) return []
    return fetchRegions(`${REGION_API_BASE}/regencies/${encodeURIComponent(provinceId)}.json`)
  },
}
