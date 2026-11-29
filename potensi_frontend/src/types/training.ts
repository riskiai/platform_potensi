import { z } from 'zod'

export const trainingConfigSchema = z.object({
  datasetReference: z.string().trim().min(1, 'Masukkan referensi dataset.').max(120, 'Maksimal 120 karakter.'),
  treeCount: z.number('Masukkan jumlah pohon.').int('Masukkan bilangan bulat.').min(10, 'Minimal 10 pohon.').max(500, 'Maksimal 500 pohon.'),
  evaluationPercent: z.number('Masukkan persentase data evaluasi.').int('Masukkan bilangan bulat.').min(10, 'Minimal 10%.').max(40, 'Maksimal 40%.'),
})

export const trainingRequestSchema = trainingConfigSchema.extend({
  id: z.string(),
  submittedAt: z.iso.datetime(),
})

export type TrainingConfig = z.infer<typeof trainingConfigSchema>
export type TrainingRequest = z.infer<typeof trainingRequestSchema>

export interface TrainingRun extends TrainingRequest {
  status: 'pending' | 'in_progress' | 'completed'
  progress: number
}
