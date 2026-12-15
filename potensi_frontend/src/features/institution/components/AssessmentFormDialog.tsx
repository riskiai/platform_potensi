import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileQuestion, Search, Users } from 'lucide-react'
import { FormDialog } from '@/components/shared/dialogs'
import { FormField } from '@/components/shared/FormField'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'
import type { InstitutionQuestion } from '@/services/institution-question.service'
import {
  assessmentInputSchema,
  type AssessmentDefinition,
  type AssessmentInput,
  type SelectionMode,
} from '@/types/assessment-definition'
import type { Participant } from '@/types/participant'

interface Props {
  asesmen: AssessmentDefinition | null
  programName: string
  programQuestions: InstitutionQuestion[]
  programParticipants: Participant[]
  onSave: (values: AssessmentInput) => Promise<void>
  onClose: () => void
}

export function AssessmentFormDialog({
  asesmen,
  programName,
  programQuestions,
  programParticipants,
  onSave,
  onClose,
}: Props) {
  const validQuestionIdSet = useMemo(() => new Set(programQuestions.map((q) => q.id)), [programQuestions])
  const validParticipantIdSet = useMemo(() => new Set(programParticipants.map((p) => p.id)), [programParticipants])

  const [questionMode, setQuestionMode] = useState<SelectionMode>(asesmen?.questionSelectionMode ?? 'default')
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>(() =>
    (asesmen?.questionIds ?? []).filter((id) => validQuestionIdSet.has(id)),
  )
  const [questionSearch, setQuestionSearch] = useState('')

  const [participantMode, setParticipantMode] = useState<SelectionMode>(asesmen?.participantSelectionMode ?? 'default')
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<string[]>(() =>
    (asesmen?.participantIds ?? []).filter((id) => validParticipantIdSet.has(id)),
  )
  const [participantSearch, setParticipantSearch] = useState('')
  const [selectionError, setSelectionError] = useState<string | null>(null)

  const form = useForm<{ name: string; instructions: string }>({
    resolver: zodResolver(assessmentInputSchema),
    mode: 'onTouched',
    defaultValues: asesmen ? { name: asesmen.name, instructions: asesmen.instructions } : { name: '', instructions: '' },
  })
  const { errors, isSubmitting } = form.formState

  const filteredQuestions = useMemo(() => {
    const needle = questionSearch.trim().toLowerCase()
    if (!needle) return programQuestions
    return programQuestions.filter((q) =>
      `${q.code} ${q.trackName} ${q.text}`.toLowerCase().includes(needle),
    )
  }, [programQuestions, questionSearch])

  const filteredParticipants = useMemo(() => {
    const needle = participantSearch.trim().toLowerCase()
    if (!needle) return programParticipants
    return programParticipants.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(needle))
  }, [programParticipants, participantSearch])

  const toggleQuestion = (id: string) => {
    setSelectionError(null)
    setSelectedQuestionIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const toggleParticipant = (id: string) => {
    setSelectionError(null)
    setSelectedParticipantIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  return (
    <FormDialog
      open
      className="max-w-4xl"
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={asesmen ? 'Ubah asesmen' : 'Tambah asesmen'}
      description={`Program Akademik: ${programName} · Daftar bank soal dan peserta otomatis difilter untuk program ini.`}
      loading={isSubmitting}
      onSubmit={form.handleSubmit(async (values) => {
        if (questionMode === 'custom' && selectedQuestionIds.length === 0) {
          setSelectionError('Pilih minimal 1 soal pada mode Pilih Manual, atau gunakan mode Default.')
          return
        }
        if (participantMode === 'custom' && selectedParticipantIds.length === 0) {
          setSelectionError('Pilih minimal 1 peserta pada mode Pilih Manual, atau gunakan mode Default.')
          return
        }
        setSelectionError(null)

        try {
          await onSave({
            ...values,
            questionSelectionMode: questionMode,
            questionIds: questionMode === 'custom' ? selectedQuestionIds : [],
            participantSelectionMode: participantMode,
            participantIds: participantMode === 'custom' ? selectedParticipantIds : [],
          })
        } catch (error) {
          form.setError('root', { message: error instanceof Error ? error.message : 'Gagal menyimpan asesmen.' })
        }
      })}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="asesmen-name" label="Nama asesmen" required error={errors.name?.message}>
          <Input id="asesmen-name" required placeholder={`Mis. Asesmen Peminatan ${programName}`} {...form.register('name')} />
        </FormField>
        <FormField id="asesmen-instructions" label="Petunjuk untuk peserta (opsional)" error={errors.instructions?.message}>
          <Textarea id="asesmen-instructions" rows={2} placeholder="Petunjuk singkat pengerjaan…" {...form.register('instructions')} />
        </FormField>
      </div>

      {/* Seleksi Bank Soal & Peserta (Landscape 2 Kolom) */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Panel Bank Soal */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/35 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileQuestion className="size-4 text-primary" aria-hidden />
              <span className="font-heading text-sm font-bold text-foreground">Bank Soal</span>
            </div>
            <Badge tone={programQuestions.length ? 'primary' : 'warning'}>
              {questionMode === 'default'
                ? `Default (${programQuestions.length})`
                : `${selectedQuestionIds.length} / ${programQuestions.length} dipilih`}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-surface p-1">
            <button
              type="button"
              onClick={() => {
                setQuestionMode('default')
                setSelectionError(null)
              }}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors',
                questionMode === 'default'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Default (Semua)
            </button>
            <button
              type="button"
              onClick={() => {
                setQuestionMode('custom')
                setSelectionError(null)
              }}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors',
                questionMode === 'custom'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Pilih Manual
            </button>
          </div>

          {!programQuestions.length ? (
            <div className="rounded-lg border border-dashed border-border bg-surface p-3 text-xs text-muted-foreground">
              Belum ada soal di Bank Soal untuk program <strong>{programName}</strong>.{' '}
              <Link to={ROUTES.admin.questions} className="font-semibold text-primary underline" onClick={onClose}>
                Isi Bank Soal
              </Link>
            </div>
          ) : questionMode === 'default' ? (
            <p className="rounded-lg bg-surface p-3 text-xs leading-relaxed text-muted-foreground">
              Seluruh <strong>{programQuestions.length} soal</strong> dari Bank Soal program <strong>{programName}</strong> akan otomatis digunakan pada asesmen ini.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    value={questionSearch}
                    onChange={(e) => setQuestionSearch(e.target.value)}
                    placeholder="Cari soal / track…"
                    className="h-8 pl-8 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-xs"
                  onClick={() =>
                    setSelectedQuestionIds(
                      selectedQuestionIds.length === programQuestions.length ? [] : programQuestions.map((q) => q.id),
                    )
                  }
                >
                  {selectedQuestionIds.length === programQuestions.length ? 'Batal semua' : 'Pilih semua'}
                </Button>
              </div>

              <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {filteredQuestions.map((q) => {
                  const checked = selectedQuestionIds.includes(q.id)
                  return (
                    <label
                      key={q.id}
                      className={cn(
                        'flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors',
                        checked ? 'border-primary/40 bg-primary-soft/40' : 'border-border bg-surface hover:bg-surface-muted/40',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestion(q.id)}
                        className="mt-0.5 size-3.5 rounded accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <code className="font-mono font-semibold text-foreground">{q.code}</code>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {q.trackName}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-foreground">{q.text}</p>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Panel Peserta */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/35 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-primary" aria-hidden />
              <span className="font-heading text-sm font-bold text-foreground">Peserta Terkait</span>
            </div>
            <Badge tone={programParticipants.length ? 'info' : 'warning'}>
              {participantMode === 'default'
                ? `Default (${programParticipants.length})`
                : `${selectedParticipantIds.length} / ${programParticipants.length} dipilih`}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-surface p-1">
            <button
              type="button"
              onClick={() => {
                setParticipantMode('default')
                setSelectionError(null)
              }}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors',
                participantMode === 'default'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Default (Semua)
            </button>
            <button
              type="button"
              onClick={() => {
                setParticipantMode('custom')
                setSelectionError(null)
              }}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors',
                participantMode === 'custom'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Pilih Manual
            </button>
          </div>

          {!programParticipants.length ? (
            <div className="rounded-lg border border-dashed border-border bg-surface p-3 text-xs text-muted-foreground">
              Belum ada peserta aktif di program <strong>{programName}</strong>.{' '}
              <Link to={ROUTES.admin.participants} className="font-semibold text-primary underline" onClick={onClose}>
                Kelola Peserta
              </Link>
            </div>
          ) : participantMode === 'default' ? (
            <p className="rounded-lg bg-surface p-3 text-xs leading-relaxed text-muted-foreground">
              Seluruh <strong>{programParticipants.length} peserta aktif</strong> pada program <strong>{programName}</strong> akan otomatis terdaftar ke asesmen ini.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    value={participantSearch}
                    onChange={(e) => setParticipantSearch(e.target.value)}
                    placeholder="Cari nama / email…"
                    className="h-8 pl-8 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 px-2 text-xs"
                  onClick={() =>
                    setSelectedParticipantIds(
                      selectedParticipantIds.length === programParticipants.length
                        ? []
                        : programParticipants.map((p) => p.id),
                    )
                  }
                >
                  {selectedParticipantIds.length === programParticipants.length ? 'Batal semua' : 'Pilih semua'}
                </Button>
              </div>

              <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {filteredParticipants.map((p) => {
                  const checked = selectedParticipantIds.includes(p.id)
                  return (
                    <label
                      key={p.id}
                      className={cn(
                        'flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-xs transition-colors',
                        checked ? 'border-primary/40 bg-primary-soft/40' : 'border-border bg-surface hover:bg-surface-muted/40',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleParticipant(p.id)}
                        className="size-3.5 rounded accent-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{p.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{p.email}</p>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {selectionError ? (
        <p role="alert" className="text-sm text-destructive">
          {selectionError}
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
