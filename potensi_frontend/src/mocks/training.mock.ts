import { trainingConfigSchema, type TrainingConfig, type TrainingRequest, type TrainingRun } from '@/types/training'

const queueMs = 2_000
const durationMs = 10_000

function toRun(request: TrainingRequest, now: number): TrainingRun {
  const elapsed = now - Date.parse(request.submittedAt)
  if (elapsed < queueMs) return { ...request, status: 'pending', progress: 0 }
  const progress = Math.min(100, Math.floor((elapsed - queueMs) * 100 / durationMs))
  return { ...request, status: progress === 100 ? 'completed' : 'in_progress', progress }
}

export function listMockTraining(requests: TrainingRequest[]) {
  const now = Date.now()
  return requests.map(request => toRun(request, now))
}

export function createMockTraining(requests: TrainingRequest[], input: TrainingConfig): TrainingRequest {
  const now = Date.now()
  if (requests.some(request => toRun(request, now).status !== 'completed')) {
    throw new Error('Masih ada simulasi untuk program ini. Tunggu sampai selesai.')
  }
  return { ...trainingConfigSchema.parse(input), id: crypto.randomUUID(), submittedAt: new Date(now).toISOString() }
}
