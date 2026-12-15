import { z } from 'zod'

export const assessmentInputSchema = z.object({
  name: z.string().trim().min(1, 'Masukkan nama asesmen.').max(120, 'Maksimal 120 karakter.'),
  instructions: z.string().trim().max(2000, 'Maksimal 2.000 karakter.'),
})

export const questionInputSchema = z.object({
  text: z.string().trim().min(1, 'Masukkan teks pertanyaan.').max(1000, 'Maksimal 1.000 karakter.'),
})
export type QuestionInput = z.infer<typeof questionInputSchema>

export type SelectionMode = 'default' | 'custom'

export const assessmentDefinitionSchema = assessmentInputSchema.extend({
  id: z.string(),
  programId: z.string().optional(),
  questions: z.array(questionInputSchema.extend({ id: z.string() })).default([]),
  status: z.enum(['draft', 'published']),
  questionSelectionMode: z.enum(['default', 'custom']).optional(),
  questionIds: z.array(z.string()).optional(),
  assignedQuestionCount: z.number().optional(),
  participantSelectionMode: z.enum(['default', 'custom']).optional(),
  participantIds: z.array(z.string()).optional(),
  assignedParticipantCount: z.number().optional(),
})

export type AssessmentInput = z.infer<typeof assessmentInputSchema> & {
  questionSelectionMode?: SelectionMode
  questionIds?: string[]
  participantSelectionMode?: SelectionMode
  participantIds?: string[]
}
export type AssessmentDefinition = z.infer<typeof assessmentDefinitionSchema>
