import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FormDialog } from '@/components/shared/dialogs'
import { FormField } from '@/components/shared/FormField'
import { Input } from '@/components/ui/input'
import { env } from '@/lib/env'
import { MOCK_PASSWORD } from '@/mocks/fixtures/users'
import type { AcademicProgram } from '@/types/academic-program'
import { participantInputSchema, type Participant } from '@/types/participant'

const participantFormSchema = participantInputSchema.extend({
  programId: z.string().trim(),
})

export type ParticipantFormValues = z.infer<typeof participantFormSchema>

interface Props {
  peserta: Participant | null
  programs: AcademicProgram[]
  initialProgramId: string
  onSave: (values: ParticipantFormValues) => Promise<void>
  onClose: () => void
}

export function ParticipantFormDialog({ peserta, programs, initialProgramId, onSave, onClose }: Props) {
  const form = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantFormSchema),
    mode: 'onTouched',
    defaultValues: {
      name: peserta?.name ?? '',
      email: peserta?.email ?? '',
      programId: initialProgramId || programs[0]?.id || '',
    },
  })
  const { errors, isSubmitting } = form.formState

  return (
    <FormDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={peserta ? 'Ubah peserta' : 'Tambah peserta'}
      loading={isSubmitting}
      onSubmit={form.handleSubmit(async (values) => {
        if (programs.length > 0 && !values.programId) {
          form.setError('programId', { message: 'Pilih program akademik peserta.' })
          return
        }
        try {
          await onSave(values)
        } catch (error) {
          form.setError('root', { message: error instanceof Error ? error.message : 'Gagal menyimpan peserta.' })
        }
      })}
    >
      <FormField id="peserta-name" label="Nama peserta" required error={errors.name?.message}>
        <Input id="peserta-name" required placeholder="Nama lengkap peserta" {...form.register('name')} />
      </FormField>

      <FormField id="peserta-email" label="Email login" required error={errors.email?.message}>
        <Input id="peserta-email" required type="email" placeholder="nama@kampus.ac.id" {...form.register('email')} />
      </FormField>

      <FormField
        id="peserta-program"
        label="Program akademik"
        required={programs.length > 0}
        description={!programs.length ? 'Tambahkan program akademik terlebih dahulu di menu Program Akademik.' : undefined}
        error={errors.programId?.message}
      >
        <select
          id="peserta-program"
          disabled={!programs.length}
          className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none disabled:opacity-60"
          {...form.register('programId')}
        >
          {!programs.length ? (
            <option value="">Belum ada program akademik</option>
          ) : (
            <>
              <option value="">Pilih program akademik</option>
              {programs.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </>
          )}
        </select>
      </FormField>

      {env.useMock ? (
        <p className="text-xs text-muted-foreground">
          Login demo menggunakan email peserta dan sandi <strong>{MOCK_PASSWORD}</strong>.
        </p>
      ) : null}
      {errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      ) : null}
    </FormDialog>
  )
}
