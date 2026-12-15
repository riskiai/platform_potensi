import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Download, Plus, RotateCcw } from 'lucide-react'
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs'
import { FilterBar, SearchInput } from '@/components/shared/FilterBar'
import { FormField } from '@/components/shared/FormField'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Badge, type BadgeTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { programService, trackService } from '@/services/academic-program.service'
import {
  institutionQuestionService,
  type InstitutionQuestion,
} from '@/services/institution-question.service'
import {
  questionTemplateService,
  type MasterQuestionTemplate,
} from '@/services/master-ml.service'
import type { AcademicProgram } from '@/types/academic-program'
import type { AcademicTrack } from '@/types/academic-track'

const TRACK_TONES: readonly BadgeTone[] = ['primary', 'info', 'warning', 'success', 'neutral']
const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_PROGRAMS: AcademicProgram[] = []
const EMPTY_TRACKS: AcademicTrack[] = []
const EMPTY_QUESTIONS: InstitutionQuestion[] = []
const EMPTY_TEMPLATES: MasterQuestionTemplate[] = []

const questionFormSchema = z.object({
  trackId: z.string().trim().min(1, 'Pilih track akademik.'),
  text: z.string().trim().min(10, 'Pertanyaan minimal 10 karakter.').max(1000, 'Maksimal 1.000 karakter.'),
  weight: z
    .number('Masukkan bobot.')
    .min(0.5, 'Minimal 0.5.')
    .max(3, 'Maksimal 3.0.'),
})
type QuestionFormValues = z.infer<typeof questionFormSchema>

function guessBestTrackId(category: string, tracks: AcademicTrack[]): string {
  if (!tracks.length) return ''
  const target = category.trim().toLowerCase()
  const exact = tracks.find((t) => t.name.trim().toLowerCase() === target)
  if (exact) return exact.id
  const firstWord = target.split(/\s+/)[0]
  const partial = tracks.find((t) => {
    const name = t.name.trim().toLowerCase()
    return name.includes(target) || target.includes(name) || (firstWord.length >= 3 && name.includes(firstWord))
  })
  return partial?.id ?? ''
}

export function InstitutionQuestionBankPage() {
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const available = programService.available && !!institutionId
  const client = useQueryClient()

  const programsQuery = useQuery({
    queryKey: ['academic-programs', institutionId],
    queryFn: () => programService.list(institutionId),
    enabled: available,
    retry: false,
  })
  const programs = programsQuery.data ?? EMPTY_PROGRAMS

  const [selectedProgramId, setSelectedProgramId] = useState('')
  const activeProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) ?? programs[0] ?? null,
    [programs, selectedProgramId],
  )

  const tracksQuery = useQuery({
    queryKey: ['academic-tracks', institutionId, activeProgram?.id ?? ''],
    queryFn: () => trackService.list(institutionId, activeProgram!.id),
    enabled: available && !!activeProgram?.id,
    retry: false,
  })
  const tracks = tracksQuery.data ?? EMPTY_TRACKS

  const questionsKey = ['institution-question-bank', institutionId, activeProgram?.id ?? '']
  const questionsQuery = useQuery({
    queryKey: questionsKey,
    queryFn: () => institutionQuestionService.list(institutionId, activeProgram!.id),
    enabled: available && !!activeProgram?.id,
    retry: false,
  })
  const programQuestions = questionsQuery.data ?? EMPTY_QUESTIONS

  const templatesQuery = useQuery({
    queryKey: ['owner-question-templates'],
    queryFn: () => questionTemplateService.list(),
    enabled: available,
    retry: false,
  })
  const ownerTemplates = templatesQuery.data ?? EMPTY_TEMPLATES

  const [search, setSearch] = useState('')
  const [trackFilter, setTrackFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [editor, setEditor] = useState<InstitutionQuestion | null | undefined>()
  const [deleting, setDeleting] = useState<InstitutionQuestion | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  const refreshQuestions = () => client.invalidateQueries({ queryKey: questionsKey })

  const deleteMutation = useMutation({
    mutationFn: (questionId: string) =>
      institutionQuestionService.remove(institutionId, activeProgram!.id, questionId),
    onSuccess: async () => {
      setDeleting(null)
      toast.success('Soal dihapus.')
      await refreshQuestions()
    },
    onError: (err) => toast.error(err.message || 'Gagal menghapus soal.'),
  })

  const resetMutation = useMutation({
    mutationFn: () => institutionQuestionService.reset(institutionId, activeProgram!.id),
    onSuccess: async () => {
      setResetOpen(false)
      setTrackFilter('all')
      setSearch('')
      setPage(1)
      toast.success(`Seluruh soal program "${activeProgram?.name ?? ''}" dikosongkan.`)
      await refreshQuestions()
    },
    onError: (err) => toast.error(err.message || 'Gagal mereset bank soal.'),
  })

  const importMutation = useMutation({
    mutationFn: ({
      templateId,
      mapping,
      mode,
    }: {
      templateId: number
      mapping: Record<string, number | null>
      mode: 'append' | 'replace'
    }) => institutionQuestionService.importTemplate(institutionId, activeProgram!.id, { templateId, mapping, mode }),
    onSuccess: async (result) => {
      setImportOpen(false)
      setPage(1)
      toast.success(`${result.importedCount} soal dari template berhasil ditambahkan.`)
      await refreshQuestions()
    },
    onError: (err) => toast.error(err.message || 'Gagal mengimpor template soal.'),
  })

  const trackById = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks])
  const trackToneMap = useMemo(() => {
    const map = new Map<string, BadgeTone>()
    tracks.forEach((track, idx) => map.set(track.id, TRACK_TONES[idx % TRACK_TONES.length]))
    return map
  }, [tracks])

  const filteredQuestions = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return programQuestions.filter((q) => {
      if (trackFilter !== 'all' && q.trackId !== trackFilter) return false
      if (!needle) return true
      const trackLabel = trackById.get(q.trackId)?.name ?? q.trackName
      return (
        q.code.toLowerCase().includes(needle) ||
        q.text.toLowerCase().includes(needle) ||
        trackLabel.toLowerCase().includes(needle)
      )
    })
  }, [programQuestions, trackFilter, search, trackById])

  const pageCount = Math.max(1, Math.ceil(filteredQuestions.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedQuestions = useMemo(
    () => filteredQuestions.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredQuestions, safePage, pageSize],
  )

  const handleSaveQuestion = async (values: QuestionFormValues, editing?: InstitutionQuestion | null) => {
    if (!activeProgram) return
    const payload = {
      trackId: Number(values.trackId),
      text: values.text,
      weight: Math.round(values.weight * 10) / 10,
    }
    if (editing) {
      await institutionQuestionService.update(institutionId, activeProgram.id, editing.id, payload)
      toast.success(`Soal ${editing.code} diperbarui.`)
    } else {
      await institutionQuestionService.create(institutionId, activeProgram.id, payload)
      toast.success('Soal ditambahkan.')
    }
    setEditor(undefined)
    await refreshQuestions()
  }

  const canManageQuestions = !!activeProgram && tracks.length > 0

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bank Soal"
        description={
          user?.institutionName
            ? `${user.institutionName} · Kelola soal per program & track akademik (skala 1–5).`
            : 'Kelola soal per program & track akademik (skala 1–5).'
        }
        actions={
          canManageQuestions ? (
            <>
              <Button variant="outline" onClick={() => setImportOpen(true)} disabled={!ownerTemplates.length}>
                <Download aria-hidden /> Ambil Template
              </Button>
              <Button onClick={() => setEditor(null)}>
                <Plus aria-hidden /> Tambah Soal
              </Button>
            </>
          ) : undefined
        }
      />

      {!available ? (
        <Card>
          <EmptyState title="Data belum tersedia" description="Akun belum terhubung ke institusi." />
        </Card>
      ) : programsQuery.isLoading ? (
        <Card>
          <LoadingState label="Memuat program akademik…" />
        </Card>
      ) : programsQuery.isError ? (
        <Card>
          <ErrorState description="Daftar program gagal dimuat." onRetry={() => void programsQuery.refetch()} />
        </Card>
      ) : !activeProgram ? (
        <Card>
          <EmptyState
            title="Belum ada program akademik"
            description="Tambahkan program akademik dan track terlebih dahulu sebelum menyusun bank soal."
            action={
              <Button asChild>
                <Link to={ROUTES.admin.programs}>Kelola Program Akademik</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-border p-4 sm:px-5">
            <FilterBar
              actions={
                programQuestions.length > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setResetOpen(true)}
                    title="Kosongkan semua soal pada program ini"
                  >
                    <RotateCcw className="size-3.5" aria-hidden /> Reset
                  </Button>
                ) : undefined
              }
            >
              <SearchInput
                key={activeProgram.id}
                value={search}
                onChange={(val) => {
                  setSearch(val)
                  setPage(1)
                }}
                placeholder="Cari kode atau pertanyaan…"
              />

              <select
                aria-label="Pilih program akademik"
                value={activeProgram.id}
                onChange={(e) => {
                  setSelectedProgramId(e.target.value)
                  setTrackFilter('all')
                  setSearch('')
                  setPage(1)
                }}
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
              >
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter track akademik"
                value={trackFilter}
                disabled={!tracks.length}
                onChange={(e) => {
                  setTrackFilter(e.target.value)
                  setPage(1)
                }}
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none disabled:opacity-60"
              >
                <option value="all">Semua Track</option>
                {tracks.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.name}
                  </option>
                ))}
              </select>
            </FilterBar>
          </div>

          {tracksQuery.isLoading || questionsQuery.isLoading ? (
            <LoadingState label="Memuat bank soal…" />
          ) : tracksQuery.isError ? (
            <ErrorState description="Daftar track gagal dimuat." onRetry={() => void tracksQuery.refetch()} />
          ) : questionsQuery.isError ? (
            <ErrorState description="Daftar bank soal gagal dimuat." onRetry={() => void questionsQuery.refetch()} />
          ) : !tracks.length ? (
            <EmptyState
              title={`Program "${activeProgram.name}" belum punya Track Akademik`}
              description="Setiap soal harus diarahkan ke salah satu track akademik. Tambahkan track terlebih dahulu."
              action={
                <Button asChild>
                  <Link to={ROUTES.admin.tracks}>Kelola Track Akademik</Link>
                </Button>
              }
            />
          ) : !filteredQuestions.length ? (
            <EmptyState
              title={programQuestions.length ? 'Soal tidak ditemukan' : 'Belum ada soal untuk program ini'}
              description={
                programQuestions.length
                  ? 'Ubah kata kunci pencarian atau filter track.'
                  : 'Buat pertanyaan sendiri atau ambil dari template bawaan platform.'
              }
              action={
                !programQuestions.length ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    {ownerTemplates.length ? (
                      <Button variant="outline" onClick={() => setImportOpen(true)}>
                        <Download aria-hidden /> Ambil Template
                      </Button>
                    ) : null}
                    <Button onClick={() => setEditor(null)}>
                      <Plus aria-hidden /> Tambah Soal
                    </Button>
                  </div>
                ) : undefined
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Kode</TableHead>
                    <TableHead className="w-40">Track</TableHead>
                    <TableHead>Pertanyaan</TableHead>
                    <TableHead className="w-20 text-right">Bobot</TableHead>
                    <TableHead className="w-32 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedQuestions.map((question) => {
                    const trackLabel = trackById.get(question.trackId)?.name ?? question.trackName
                    return (
                      <TableRow key={question.id}>
                        <TableCell>
                          <code className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                            {question.code}
                          </code>
                        </TableCell>
                        <TableCell>
                          <Badge tone={trackToneMap.get(question.trackId) ?? 'neutral'}>{trackLabel}</Badge>
                        </TableCell>
                        <TableCell className="max-w-xl whitespace-normal leading-relaxed">{question.text}</TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{question.weight.toFixed(1)}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button size="sm" variant="outline" onClick={() => setEditor(question)}>
                              Ubah
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeleting(question)}
                            >
                              Hapus
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              <div className="border-t border-border px-4 py-3 sm:px-5">
                <Pagination
                  page={safePage}
                  pageSize={pageSize}
                  total={filteredQuestions.length}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size)
                    setPage(1)
                  }}
                />
              </div>
            </>
          )}
        </Card>
      )}

      {editor !== undefined && activeProgram && tracks.length > 0 ? (
        <AdminQuestionFormDialog
          programName={activeProgram.name}
          tracks={tracks}
          question={editor}
          onClose={() => setEditor(undefined)}
          onSave={(values) => handleSaveQuestion(values, editor)}
        />
      ) : null}

      {importOpen && activeProgram && tracks.length > 0 && ownerTemplates.length > 0 ? (
        <ImportTemplateDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          programName={activeProgram.name}
          tracks={tracks}
          templates={ownerTemplates}
          existingCount={programQuestions.length}
          loading={importMutation.isPending}
          onImport={(template, mapping, mode) => {
            const numericMap: Record<string, number | null> = {}
            for (const [cat, id] of Object.entries(mapping)) {
              numericMap[cat] = id ? Number(id) : null
            }
            importMutation.mutate({
              templateId: Number(template.id),
              mapping: numericMap,
              mode,
            })
          }}
        />
      ) : null}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title={deleting ? `Hapus soal ${deleting.code}?` : 'Hapus soal?'}
        description={deleting?.text}
        confirmLabel="Hapus"
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id)
        }}
      />

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={activeProgram ? `Reset bank soal ${activeProgram.name}?` : 'Reset bank soal?'}
        description={`Seluruh ${programQuestions.length} soal pada program ini akan dihapus dari database.`}
        confirmLabel="Reset soal"
        variant="destructive"
        loading={resetMutation.isPending}
        onConfirm={() => resetMutation.mutate()}
      />
    </div>
  )
}

function AdminQuestionFormDialog({
  programName,
  tracks,
  question,
  onClose,
  onSave,
}: {
  programName: string
  tracks: AcademicTrack[]
  question: InstitutionQuestion | null
  onClose: () => void
  onSave: (values: QuestionFormValues) => Promise<void>
}) {
  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    mode: 'onTouched',
    defaultValues: {
      trackId: question?.trackId && tracks.some((t) => t.id === question.trackId) ? question.trackId : tracks[0]?.id ?? '',
      text: question?.text ?? '',
      weight: question?.weight ?? 1.2,
    },
  })

  return (
    <FormDialog
      open
      title={question ? `Ubah Soal (${question.code})` : 'Tambah Soal'}
      description={`Program Akademik: ${programName} · Skala jawaban peserta 1–5.`}
      submitLabel="Simpan"
      loading={form.formState.isSubmitting}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await onSave(values)
        } catch (err) {
          form.setError('root', { message: err instanceof Error ? err.message : 'Gagal menyimpan soal.' })
        }
      })}
    >
      <FormField id="admin-q-track" label="Track akademik" required error={form.formState.errors.trackId?.message}>
        <select
          id="admin-q-track"
          className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
          {...form.register('trackId')}
        >
          {tracks.map((track) => (
            <option key={track.id} value={track.id}>
              {track.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField id="admin-q-text" label="Teks pertanyaan" required error={form.formState.errors.text?.message}>
        <Textarea id="admin-q-text" rows={4} placeholder="Tulis pertanyaan skala 1–5…" {...form.register('text')} />
      </FormField>

      <FormField
        id="admin-q-weight"
        label="Bobot (weight)"
        description="Rentang 0.5 – 3.0."
        required
        error={form.formState.errors.weight?.message}
      >
        <Input
          id="admin-q-weight"
          type="number"
          step="0.1"
          min="0.5"
          max="3"
          {...form.register('weight', { valueAsNumber: true })}
        />
      </FormField>

      {form.formState.errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.root.message}
        </p>
      ) : null}
    </FormDialog>
  )
}

function ImportTemplateDialog({
  open,
  onOpenChange,
  programName,
  tracks,
  templates,
  existingCount,
  loading,
  onImport,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  programName: string
  tracks: AcademicTrack[]
  templates: MasterQuestionTemplate[]
  existingCount: number
  loading: boolean
  onImport: (template: MasterQuestionTemplate, mapping: Record<string, string>, mode: 'append' | 'replace') => void
}) {
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId) ?? templates[0],
    [templates, templateId],
  )

  const [mapping, setMapping] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const track of templates[0]?.tracks ?? []) {
      initial[track.category] = guessBestTrackId(track.category, tracks)
    }
    return initial
  })
  const [mode, setMode] = useState<'append' | 'replace'>(existingCount > 0 ? 'append' : 'replace')

  const switchTemplate = (nextId: string) => {
    setTemplateId(nextId)
    const nextTpl = templates.find((t) => t.id === nextId) ?? templates[0]
    const nextMap: Record<string, string> = {}
    for (const track of nextTpl?.tracks ?? []) {
      nextMap[track.category] = guessBestTrackId(track.category, tracks)
    }
    setMapping(nextMap)
  }

  const importCount = useMemo(() => {
    if (!selectedTemplate) return 0
    return selectedTemplate.questions.filter((q) => !!mapping[q.category]).length
  }, [selectedTemplate, mapping])

  return (
    <Dialog open={open} onOpenChange={(o) => !loading && onOpenChange(o)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Ambil dari Template Bank Soal</DialogTitle>
          <DialogDescription>
            Pilih template contoh platform dan sesuaikan tiap kategori ke track milik program <strong>{programName}</strong>.
          </DialogDescription>
        </DialogHeader>

        {selectedTemplate ? (
          <div className="space-y-4">
            <FormField id="import-template-select" label="Template sumber">
              <select
                id="import-template-select"
                value={selectedTemplate.id}
                onChange={(e) => switchTemplate(e.target.value)}
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
              >
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.programName} ({tpl.questions.length} soal)
                  </option>
                ))}
              </select>
            </FormField>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase">Pemetaan Kategori → Track Institusi</p>
              {selectedTemplate.tracks.map((tplTrack) => {
                const count = selectedTemplate.questions.filter((q) => q.category === tplTrack.category).length
                return (
                  <div
                    key={tplTrack.key}
                    className="grid items-center gap-2 rounded-lg border border-border bg-surface-muted/40 p-3 sm:grid-cols-[1fr_1.2fr]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">{tplTrack.category}</p>
                      <p className="text-xs text-muted-foreground">{count} soal di template</p>
                    </div>
                    <select
                      aria-label={`Tujuan track untuk ${tplTrack.category}`}
                      value={mapping[tplTrack.category] ?? ''}
                      onChange={(e) => setMapping((prev) => ({ ...prev, [tplTrack.category]: e.target.value }))}
                      className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                    >
                      <option value="">— Lewati kategori ini —</option>
                      {tracks.map((track) => (
                        <option key={track.id} value={track.id}>
                          {track.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )
              })}
              <p className="text-xs text-muted-foreground">
                Track tujuan belum ada di daftar? Tambahkan dulu di{' '}
                <Link
                  to={ROUTES.admin.tracks}
                  onClick={() => onOpenChange(false)}
                  className="font-semibold text-primary hover:underline"
                >
                  Track Akademik
                </Link>
                .
              </p>
            </div>

            {existingCount > 0 ? (
              <FormField id="import-mode" label="Mode impor">
                <select
                  id="import-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as 'append' | 'replace')}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option value="append">Tambahkan ke {existingCount} soal yang sudah ada</option>
                  <option value="replace">Ganti seluruh soal program ini</option>
                </select>
              </FormField>
            ) : null}
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={loading} onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            loading={loading}
            disabled={!selectedTemplate || importCount === 0}
            onClick={() => {
              if (selectedTemplate) onImport(selectedTemplate, mapping, mode)
            }}
          >
            Impor {importCount} Soal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
