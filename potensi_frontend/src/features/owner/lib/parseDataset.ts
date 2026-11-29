import { DATASET_COLUMNS, type DatasetRow } from '@/types/dataset'

type ParseResult =
  | { rows: DatasetRow[]; errors?: never }
  | { errors: string[]; rows?: never }

function parseLine(line: string, separator: ',' | ';') {
  if (line.length > 2048) return null
  const field = separator === ',' ? /\s*(?:"((?:[^"]|"")*)"\s*|([^",]*))(,|$)/y : /\s*(?:"((?:[^"]|"")*)"\s*|([^";]*))(;|$)/y
  const values: string[] = []
  while (true) {
    const match = field.exec(line)
    if (!match) return null
    values.push((match[1]?.replaceAll('""', '"') ?? match[2] ?? '').trim())
    if (!match[3]) return values
  }
}

const normalizeHeader = (header: string) => header.toLowerCase().replaceAll('_', ' ').replace(/\s+/g, ' ')
const normalizeLabel = (label: string) => label.trim().toLocaleLowerCase('id')

export function parseDataset(content: string, labels: string[]): ParseResult {
  const lines = content.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)
  const headerIndex = lines.findIndex(line => line.trim())
  if (headerIndex < 0) return { errors: ['File CSV kosong.'] }

  const header = lines[headerIndex]!
  const separator = (parseLine(header, ',')?.length ?? 0) > 1 ? ',' : ';'
  const headers = parseLine(header, separator)?.map(normalizeHeader) ?? []
  const indices = DATASET_COLUMNS.map(column => headers.indexOf(normalizeHeader(column)))
  if (headers.length !== DATASET_COLUMNS.length || indices.includes(-1)) {
    return { errors: ['Gunakan keenam kolom yang ada pada template CSV.'] }
  }

  const labelNames = new Map(labels.map(label => [normalizeLabel(label), label]))
  const rows: DatasetRow[] = []
  const errors: string[] = []
  for (let index = headerIndex + 1; index < lines.length; index++) {
    const line = lines[index]!
    if (!line.trim()) continue
    const values = parseLine(line, separator)
    if (!values || values.length !== headers.length) {
      errors.push(`Baris ${index + 1}: jumlah kolom atau tanda kutip tidak valid.`)
    } else {
      const scoreValues = indices.slice(0, -1).map(column => values[column]!)
      const label = labelNames.get(normalizeLabel(values[indices.at(-1)!]!))
      if (scoreValues.some(value => !/^[1-5]$/.test(value))) {
        errors.push(`Baris ${index + 1}: semua skor harus bilangan bulat 1–5.`)
      } else if (!label) {
        errors.push(`Baris ${index + 1}: label harus sesuai dengan jalur peminatan program ini.`)
      } else {
        rows.push({ scores: scoreValues.map(Number), label })
      }
    }
    if (errors.length === 8) {
      errors.push('Perbaiki baris ini, lalu periksa ulang file untuk melihat kesalahan berikutnya.')
      break
    }
  }
  if (errors.length) return { errors }
  if (!rows.length) return { errors: ['Tambahkan minimal satu baris data di bawah header.'] }
  return { rows }
}
