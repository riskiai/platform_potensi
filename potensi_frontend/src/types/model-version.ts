import type { TrainingRequest } from './training'

export interface ModelVersion extends TrainingRequest {
  version: number
  active: boolean
}
