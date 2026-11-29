import { z } from 'zod'

export const DATASET_COLUMNS = ['Programming', 'Data Analysis', 'AI Interest', 'Networking', 'Infrastructure', 'Label'] as const
export const DATASET_SIZE_LIMIT = 256 * 1024
export const DATASET_PREVIEW_ROWS = 5

export const datasetRowSchema = z.object({
  scores: z.array(z.number().int().min(1).max(5)).length(DATASET_COLUMNS.length - 1),
  label: z.string().min(1),
})

export const datasetInputSchema = z.object({
  fileName: z.string().min(1),
  rows: z.array(datasetRowSchema).min(1),
})

export const datasetSchema = datasetInputSchema.extend({ savedAt: z.iso.datetime() })
export type DatasetRow = z.infer<typeof datasetRowSchema>
export type DatasetInput = z.infer<typeof datasetInputSchema>
