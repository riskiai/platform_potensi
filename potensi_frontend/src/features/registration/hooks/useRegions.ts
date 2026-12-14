import { useQuery } from '@tanstack/react-query'
import { FALLBACK_PROVINCES } from '@/constants/indonesia'
import { regionService } from '@/services/region.service'

const ONE_HOUR = 60 * 60 * 1000

export function useProvinces() {
  return useQuery({
    queryKey: ['regions', 'provinces'],
    queryFn: regionService.listProvinces,
    staleTime: Infinity,
    gcTime: ONE_HOUR,
    placeholderData: [...FALLBACK_PROVINCES],
  })
}

export function useRegencies(provinceId: string | undefined) {
  return useQuery({
    queryKey: ['regions', 'regencies', provinceId ?? ''],
    queryFn: () => regionService.listRegencies(provinceId ?? ''),
    enabled: !!provinceId,
    staleTime: Infinity,
    gcTime: ONE_HOUR,
    retry: 1,
  })
}
