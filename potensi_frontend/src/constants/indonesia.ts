export interface RegionOption {
  id: string
  name: string
  /** Kata kunci tambahan agar mudah dicari (mis. "DKI", "DIY", "Jogja"). */
  keywords?: string
}

/** Daftar 38 provinsi resmi (Kemendagri / Emsifa v2) sebagai fallback lokal. */
export const FALLBACK_PROVINCES: readonly RegionOption[] = [
  { id: '11', name: 'Aceh', keywords: 'NAD Nanggroe Aceh Darussalam' },
  { id: '51', name: 'Bali' },
  { id: '36', name: 'Banten' },
  { id: '17', name: 'Bengkulu' },
  { id: '34', name: 'Daerah Istimewa Yogyakarta', keywords: 'DI Yogyakarta DIY Jogja Yogya' },
  { id: '31', name: 'Daerah Khusus Ibukota Jakarta', keywords: 'DKI Jakarta' },
  { id: '75', name: 'Gorontalo' },
  { id: '15', name: 'Jambi' },
  { id: '32', name: 'Jawa Barat', keywords: 'Jabar' },
  { id: '33', name: 'Jawa Tengah', keywords: 'Jateng' },
  { id: '35', name: 'Jawa Timur', keywords: 'Jatim' },
  { id: '61', name: 'Kalimantan Barat', keywords: 'Kalbar' },
  { id: '63', name: 'Kalimantan Selatan', keywords: 'Kalsel' },
  { id: '62', name: 'Kalimantan Tengah', keywords: 'Kalteng' },
  { id: '64', name: 'Kalimantan Timur', keywords: 'Kaltim' },
  { id: '65', name: 'Kalimantan Utara', keywords: 'Kaltara' },
  { id: '19', name: 'Kepulauan Bangka Belitung', keywords: 'Babel' },
  { id: '21', name: 'Kepulauan Riau', keywords: 'Kepri' },
  { id: '18', name: 'Lampung' },
  { id: '81', name: 'Maluku' },
  { id: '82', name: 'Maluku Utara', keywords: 'Malut' },
  { id: '52', name: 'Nusa Tenggara Barat', keywords: 'NTB' },
  { id: '53', name: 'Nusa Tenggara Timur', keywords: 'NTT' },
  { id: '91', name: 'Papua' },
  { id: '92', name: 'Papua Barat' },
  { id: '96', name: 'Papua Barat Daya' },
  { id: '95', name: 'Papua Pegunungan' },
  { id: '93', name: 'Papua Selatan' },
  { id: '94', name: 'Papua Tengah' },
  { id: '14', name: 'Riau' },
  { id: '76', name: 'Sulawesi Barat', keywords: 'Sulbar' },
  { id: '73', name: 'Sulawesi Selatan', keywords: 'Sulsel' },
  { id: '72', name: 'Sulawesi Tengah', keywords: 'Sulteng' },
  { id: '74', name: 'Sulawesi Tenggara', keywords: 'Sultra' },
  { id: '71', name: 'Sulawesi Utara', keywords: 'Sulut' },
  { id: '13', name: 'Sumatera Barat', keywords: 'Sumbar' },
  { id: '16', name: 'Sumatera Selatan', keywords: 'Sumsel' },
  { id: '12', name: 'Sumatera Utara', keywords: 'Sumut' },
] as const

export const PROVINCES = FALLBACK_PROVINCES.map((p) => p.name)

const LEGACY_PROVINCE_ALIASES: Record<string, string> = {
  'dki jakarta': 'Daerah Khusus Ibukota Jakarta',
  'di yogyakarta': 'Daerah Istimewa Yogyakarta',
}

export function normalizeProvinceName(value: string): string {
  const trimmed = value.trim()
  return LEGACY_PROVINCE_ALIASES[trimmed.toLowerCase()] ?? trimmed
}
