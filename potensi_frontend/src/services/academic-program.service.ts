import type { ModelVersion } from '@/types/model-version'
import { createMockTraining, listMockTraining } from '@/mocks/training.mock'
import { trainingRequestSchema, type TrainingConfig, type TrainingRun } from '@/types/training'
import { DATASET_SIZE_LIMIT, datasetInputSchema, datasetSchema, type DatasetInput } from '@/types/dataset'
import { assessmentDefinitionSchema, assessmentInputSchema, type AssessmentDefinition, type AssessmentInput, questionInputSchema, type QuestionInput } from '@/types/assessment-definition'
import { trackSchema, type AcademicTrack, type TrackInput } from '@/types/academic-track'
import { z } from 'zod'
import { programSchema, type AcademicProgram, type ProgramInput } from '@/types/academic-program'
import { env } from '@/lib/env'
import { apiClient } from '@/services/api-client'
import type { RecommendationPayload } from '@/services/master-ml.service'

export type ProgramDataset = z.infer<typeof datasetSchema>

export interface PublishedAssessmentSummary {
  id: string
  programId?: string
  name: string
  instructions: string
  programName: string
  questionCount: number
  attemptStatus?: 'pending' | 'in_progress' | 'completed'
  answeredCount?: number
  submittedAt?: string | null
  recommendation?: RecommendationPayload | null
}

const records = z.array(programSchema.extend({
  id: z.string(),
  dataset: datasetSchema.optional(),
  activeModelId: z.string().optional(),
  training: z.array(trainingRequestSchema).default([]),
  assessments: z.array(assessmentDefinitionSchema).default([]),
  tracks: z.array(trackSchema.extend({ id: z.string() })).default([]),
}))

function storageKey(institutionId: string) {
  if (!institutionId) throw new Error('Data program institusi belum tersedia.')
  return 'potensi.mock.programs.' + institutionId
}

function read(key: string) {
  return records.parse(JSON.parse(localStorage.getItem(key) ?? '[]'))
}

function instPath(institutionId: string) {
  if (!institutionId) throw new Error('Data program institusi belum tersedia.')
  return `/institutions/${encodeURIComponent(institutionId)}`
}

export const programService = {
  available: true,
  async list(institutionId: string): Promise<AcademicProgram[]> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/programs`)
      return data?.data ?? []
    }
    return read(storageKey(institutionId)).sort((a, b) => a.name.localeCompare(b.name, 'id'))
  },
  async save(institutionId: string, input: ProgramInput, id?: string) {
    const values = programSchema.parse(input)
    if (!env.useMock) {
      const base = `${instPath(institutionId)}/programs`
      if (id) {
        await apiClient.put(`${base}/${encodeURIComponent(id)}`, values)
      } else {
        await apiClient.post(base, values)
      }
      return
    }

    const key = storageKey(institutionId)
    const programs = read(key)
    if (id && !programs.some(program => program.id === id)) throw new Error('Program sudah dihapus.')
    if (programs.some(program => program.id !== id && program.name.toLowerCase() === values.name.toLowerCase())) {
      throw new Error('Nama program sudah digunakan di institusi ini.')
    }
    const existing = programs.find(program => program.id === id)
    const updated = { ...existing, ...values, tracks: existing?.tracks ?? [], assessments: existing?.assessments ?? [], id: id ?? crypto.randomUUID() }
    localStorage.setItem(key, JSON.stringify([...programs.filter(program => program.id !== id), updated]))
  },
  async remove(institutionId: string, id: string) {
    if (!env.useMock) {
      await apiClient.delete(`${instPath(institutionId)}/programs/${encodeURIComponent(id)}`)
      return
    }

    const key = storageKey(institutionId)
    const programs = read(key)
    const parent = programs.find(program => program.id === id)
    if (parent?.dataset) throw new Error('Hapus dataset pada program ini terlebih dahulu.')
    if (parent?.assessments.length) throw new Error('Hapus asesmen pada program ini terlebih dahulu.')
    if (parent?.tracks.length) {
      throw new Error('Hapus track pada program ini terlebih dahulu.')
    }
    localStorage.setItem(key, JSON.stringify(programs.filter(program => program.id !== id)))
  },
}

function readParent(institutionId: string, programId: string) {
  const key = storageKey(institutionId)
  const programs = read(key)
  const parent = programs.find(program => program.id === programId)
  if (!parent) throw new Error('Program induk sudah tidak tersedia.')
  return { key, programs, parent }
}

export const trackService = {
  async list(institutionId: string, programId: string): Promise<AcademicTrack[]> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/tracks`)
      return (data?.data ?? []) as AcademicTrack[]
    }
    return readParent(institutionId, programId).parent.tracks.sort((a, b) => a.name.localeCompare(b.name, 'id'))
  },
  async save(institutionId: string, programId: string, input: TrackInput, id?: string) {
    const values = trackSchema.parse(input)
    if (!env.useMock) {
      const base = `${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/tracks`
      if (id) {
        await apiClient.put(`${base}/${encodeURIComponent(id)}`, values)
      } else {
        await apiClient.post(base, values)
      }
      return
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    if (id && !parent.tracks.some(track => track.id === id)) throw new Error('Track sudah dihapus.')
    if (parent.tracks.some(track => track.id !== id && track.name.toLowerCase() === values.name.toLowerCase())) {
      throw new Error('Nama track sudah digunakan dalam program ini.')
    }
    parent.tracks = [...parent.tracks.filter(track => track.id !== id), { ...values, id: id ?? crypto.randomUUID() }]
    localStorage.setItem(key, JSON.stringify(programs))
  },
  async remove(institutionId: string, programId: string, id: string) {
    if (!env.useMock) {
      await apiClient.delete(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/tracks/${encodeURIComponent(id)}`)
      return
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    parent.tracks = parent.tracks.filter(track => track.id !== id)
    localStorage.setItem(key, JSON.stringify(programs))
  },
}

export const assessmentService = {
  async findNames(institutionId: string, assessmentIds: string[]): Promise<Map<string, string>> {
    if (!env.useMock) {
      const requested = new Set(assessmentIds)
      const published = await this.listPublished(institutionId)
      return new Map(published.filter((a) => requested.has(a.id)).map((a) => [a.id, a.name] as const))
    }

    const requested = new Set(assessmentIds)
    return new Map(read(storageKey(institutionId)).flatMap(program => program.assessments
      .filter(assessment => requested.has(assessment.id))
      .map(assessment => [assessment.id, assessment.name] as const)))
  },
  async getPublished(institutionId: string, assessmentId: string): Promise<AssessmentDefinition | null> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/assessments/${encodeURIComponent(assessmentId)}/attempt`)
      return (data?.data?.assessment ?? null) as AssessmentDefinition | null
    }

    for (const program of read(storageKey(institutionId))) {
      const assessment = program.assessments.find(item => item.id === assessmentId && item.status === 'published')
      if (assessment) return assessment
    }
    return null
  },
  async listPublished(institutionId: string): Promise<PublishedAssessmentSummary[]> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/assessments/published`)
      return (data?.data ?? []) as PublishedAssessmentSummary[]
    }

    return read(storageKey(institutionId))
      .flatMap(program => program.assessments
        .filter(assessment => assessment.status === 'published')
        .map(assessment => ({
          id: assessment.id,
          name: assessment.name,
          instructions: assessment.instructions,
          programName: program.name,
          questionCount: assessment.questions.length,
        })))
      .sort((a, b) => a.name.localeCompare(b.name, 'id'))
  },
  async list(institutionId: string, programId: string): Promise<AssessmentDefinition[]> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/assessments`)
      return (data?.data ?? []) as AssessmentDefinition[]
    }
    return readParent(institutionId, programId).parent.assessments.sort((a, b) => a.name.localeCompare(b.name, 'id'))
  },
  async save(institutionId: string, programId: string, input: AssessmentInput, id?: string): Promise<string> {
    const baseValues = assessmentInputSchema.parse(input)
    if (!env.useMock) {
      const base = `${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/assessments`
      const payload = {
        ...baseValues,
        ...(input.questionSelectionMode ? { questionSelectionMode: input.questionSelectionMode } : {}),
        ...(input.questionIds ? { questionIds: input.questionIds.map((qId) => Number(qId)) } : {}),
        ...(input.participantSelectionMode ? { participantSelectionMode: input.participantSelectionMode } : {}),
        ...(input.participantIds ? { participantIds: input.participantIds.map((pId) => Number(pId)) } : {}),
      }
      if (id) {
        const { data } = await apiClient.put(`${base}/${encodeURIComponent(id)}`, payload)
        return String(data?.data?.id ?? id)
      }
      const { data } = await apiClient.post(base, payload)
      return String(data?.data?.id ?? '')
    }

    const values = baseValues

    const { key, programs, parent } = readParent(institutionId, programId)
    const existing = parent.assessments.find(row => row.id === id)
    if (id && !existing) throw new Error('Asesmen sudah dihapus.')
    if (existing?.status === 'published') throw new Error('Kembalikan asesmen ke draf sebelum mengubahnya.')
    if (parent.assessments.some(row => row.id !== id && row.name.toLowerCase() === values.name.toLowerCase())) {
      throw new Error('Nama asesmen sudah digunakan pada program ini.')
    }
    const savedId = id ?? crypto.randomUUID()
    parent.assessments = [...parent.assessments.filter(row => row.id !== id), { ...values, id: savedId, questions: existing?.questions ?? [], status: 'draft' }]
    localStorage.setItem(key, JSON.stringify(programs))
    return savedId
  },
  async setStatus(institutionId: string, programId: string, id: string, status: 'draft' | 'published') {
    if (!env.useMock) {
      await apiClient.patch(
        `${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/assessments/${encodeURIComponent(id)}/status`,
        { status }
      )
      return
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    const row = parent.assessments.find(item => item.id === id)
    if (!row) throw new Error('Asesmen sudah dihapus.')
    row.status = status
    localStorage.setItem(key, JSON.stringify(programs))
  },
  async remove(institutionId: string, programId: string, id: string) {
    if (!env.useMock) {
      await apiClient.delete(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/assessments/${encodeURIComponent(id)}`)
      return
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    if (parent.assessments.find(row => row.id === id)?.status === 'published') {
      throw new Error('Kembalikan asesmen ke draf sebelum menghapusnya.')
    }
    parent.assessments = parent.assessments.filter(row => row.id !== id)
    localStorage.setItem(key, JSON.stringify(programs))
  },
}

function editableAssessment(institutionId: string, programId: string, assessmentId: string) {
  const { key, programs, parent } = readParent(institutionId, programId)
  const assessment = parent.assessments.find(item => item.id === assessmentId)
  if (!assessment) throw new Error('Asesmen sudah dihapus.')
  if (assessment.status !== 'draft') throw new Error('Kembalikan asesmen ke draf untuk mengubah soal.')
  return { assessment, persist: () => localStorage.setItem(key, JSON.stringify(programs)) }
}

export const questionService = {
  async save(institutionId: string, programId: string, assessmentId: string, input: QuestionInput, id?: string) {
    const values = questionInputSchema.parse(input)
    if (!env.useMock) {
      const base = `${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/assessments/${encodeURIComponent(assessmentId)}/questions`
      if (id) {
        await apiClient.put(`${base}/${encodeURIComponent(id)}`, values)
      } else {
        await apiClient.post(base, values)
      }
      return
    }

    const { assessment, persist } = editableAssessment(institutionId, programId, assessmentId)
    if (id) {
      const row = assessment.questions.find(item => item.id === id)
      if (!row) throw new Error('Soal sudah dihapus.')
      row.text = values.text
    } else {
      assessment.questions.push({ ...values, id: crypto.randomUUID() })
    }
    persist()
  },
  async remove(institutionId: string, programId: string, assessmentId: string, id: string) {
    if (!env.useMock) {
      await apiClient.delete(
        `${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/assessments/${encodeURIComponent(assessmentId)}/questions/${encodeURIComponent(id)}`
      )
      return
    }

    const { assessment, persist } = editableAssessment(institutionId, programId, assessmentId)
    assessment.questions = assessment.questions.filter(item => item.id !== id)
    persist()
  },
}

export const datasetService = {
  async get(institutionId: string, programId: string): Promise<ProgramDataset | null> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/dataset`)
      return (data?.data ?? null) as ProgramDataset | null
    }
    const { parent } = readParent(institutionId, programId)
    return parent.dataset ?? null
  },
  async save(institutionId: string, programId: string, input: DatasetInput): Promise<ProgramDataset> {
    const values = datasetInputSchema.parse(input)
    if (!env.useMock) {
      const { data } = await apiClient.post(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/dataset`, values)
      return data?.data as ProgramDataset
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    const labels = new Set(parent.tracks.map(track => track.name))
    if (values.rows.some(row => !labels.has(row.label))) {
      throw new Error('Jalur peminatan telah berubah. Periksa ulang file CSV.')
    }
    const dataset = { ...values, savedAt: new Date().toISOString() }
    const serialized = JSON.stringify(dataset)
    if (new Blob([serialized]).size > DATASET_SIZE_LIMIT * 2) throw new Error('Dataset terlalu besar untuk penyimpanan demo.')
    parent.dataset = dataset
    localStorage.setItem(key, JSON.stringify(programs))
    return dataset
  },
  async remove(institutionId: string, programId: string) {
    if (!env.useMock) {
      await apiClient.delete(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/dataset`)
      return
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    delete parent.dataset
    localStorage.setItem(key, JSON.stringify(programs))
  },
}

export const trainingService = {
  async list(institutionId: string, programId: string): Promise<TrainingRun[]> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/training`)
      return (data?.data ?? []) as TrainingRun[]
    }
    const { parent } = readParent(institutionId, programId)
    return listMockTraining(parent.training)
  },
  async start(institutionId: string, programId: string, config: TrainingConfig): Promise<TrainingRun[]> {
    const values = trainingRequestSchema.pick({ datasetReference: true, treeCount: true, evaluationPercent: true }).parse(config)
    if (!env.useMock) {
      const { data } = await apiClient.post(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/training`, values)
      return (data?.data ?? []) as TrainingRun[]
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    const request = createMockTraining(parent.training, config)
    parent.training.unshift(request)
    localStorage.setItem(key, JSON.stringify(programs))
    return listMockTraining(parent.training)
  },
}

function completedModels(requests: Parameters<typeof listMockTraining>[0], activeId?: string): ModelVersion[] {
  const completed = listMockTraining(requests).filter(run => run.status === 'completed')
  return completed.map(({ status: _status, progress: _progress, ...request }, index) => ({
    ...request,
    version: completed.length - index,
    active: request.id === activeId,
  }))
}

export const modelService = {
  async list(institutionId: string, programId: string): Promise<ModelVersion[]> {
    if (!env.useMock) {
      const { data } = await apiClient.get(`${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/models`)
      return (data?.data ?? []) as ModelVersion[]
    }
    const { parent } = readParent(institutionId, programId)
    return completedModels(parent.training, parent.activeModelId)
  },
  async setActive(institutionId: string, programId: string, nextId?: string, expectedActiveId?: string): Promise<ModelVersion[]> {
    if (!env.useMock) {
      const { data } = await apiClient.put(
        `${instPath(institutionId)}/programs/${encodeURIComponent(programId)}/models/active`,
        { nextId: nextId ?? null, expectedActiveId: expectedActiveId ?? null }
      )
      return (data?.data ?? []) as ModelVersion[]
    }

    const { key, programs, parent } = readParent(institutionId, programId)
    const versions = completedModels(parent.training, parent.activeModelId)
    const current = versions.find(model => model.active)?.id
    if (current !== expectedActiveId && current !== nextId) {
      throw new Error('Versi aktif sudah berubah. Tinjau ulang sebelum melanjutkan.')
    }
    if (nextId && !versions.some(model => model.id === nextId)) throw new Error('Versi model belum tersedia.')

    parent.activeModelId = nextId
    localStorage.setItem(key, JSON.stringify(programs))
    return completedModels(parent.training, nextId)
  },
}