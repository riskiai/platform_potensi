import type { TrainingRequest } from './training'

export type ModelEvaluationMetric = {
  metric: string
  percent: number
  description: string
}

export interface ModelVersion extends TrainingRequest {
  version: number
  active: boolean
  metrics?: ModelEvaluationMetric[] | null
}
