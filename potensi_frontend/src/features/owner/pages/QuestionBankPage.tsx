import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Check, Code2, Copy, Pencil, Plus, Trash2 } from 'lucide-react'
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
import {
  questionTemplateService,
  type MasterQuestionTemplate,
  type MasterTemplateQuestion,
} from '@/services/master-ml.service'

const TRACK_TONES: readonly BadgeTone[] = ['primary', 'info', 'warning', 'success', 'neutral']
const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_TEMPLATES: MasterQuestionTemplate[] = []
const QUERY_KEY = ['owner-question-templates'] as const

const questionFormSchema = z.object({
  category: z.string().trim().min(1, 'Pilih track peminatan.'),
  text: z.string().trim().min(10, 'Teks pertanyaan minimal 10 karakter.').max(1000, 'Maksimal 1.000 karakter.'),
  weight: z
    .number('Masukkan bobot pertanyaan.')
    .min(0.5, 'Bobot minimal 0.5.')
    .max(3, 'Bobot maksimal 3.0.'),
})
type QuestionFormValues = z.infer<typeof questionFormSchema>

const templateFormSchema = z.object({
  programName: z.string().trim().min(2, 'Masukkan nama program akademik.').max(120, 'Maksimal 120 karakter.'),
  tracksText: z
    .string()
    .trim()
    .min(2, 'Masukkan minimal 2 track peminatan, dipisahkan koma.')
    .refine(
      (val) =>
        val
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean).length >= 2,
      'Minimal 2 track peminatan (pisahkan dengan koma, mis. Audit, Perpajakan).',
    ),
})
type TemplateFormValues = z.infer<typeof templateFormSchema>

export function QuestionBankPage() {
  const client = useQueryClient()
  const templatesQuery = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => questionTemplateService.list(),
    retry: false,
  })
  const templates = templatesQuery.data ?? EMPTY_TEMPLATES

  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [trackFilter, setTrackFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [questionEditor, setQuestionEditor] = useState<MasterTemplateQuestion | null | undefined>()
  const [deletingQuestion, setDeletingQuestion] = useState<MasterTemplateQuestion | null>(null)
  const [templateEditor, setTemplateEditor] = useState<MasterQuestionTemplate | null | undefined>()
  const [deletingTemplate, setDeletingTemplate] = useState<MasterQuestionTemplate | null>(null)
  const [jsonPreviewOpen, setJsonPreviewOpen] = useState(false)

  const activeTemplate = useMemo(
    () => templates.find((tpl) => tpl.id === selectedTemplateId) ?? templates[0] ?? null,
    [templates, selectedTemplateId],
  )

  const refresh = () => client.invalidateQueries({ queryKey: QUERY_KEY })

  const deleteTemplateMutation = useMutation({
    mutationFn: (id: string) => questionTemplateService.remove(id),
    onSuccess: async (_, deletedId) => {
      setDeletingTemplate(null)
      if (selectedTemplateId === deletedId) setSelectedTemplateId('')
      setTrackFilter('all')
      setPage(1)
      toast.success('Template berhasil dihapus.')
      await refresh()
    },
    onError: (err) => toast.error(err.message || 'Gagal menghapus template.'),
  })

  const deleteQuestionMutation = useMutation({
    mutationFn: ({ templateId, questionId }: { templateId: string; questionId: string }) =>
      questionTemplateService.removeQuestion(templateId, questionId),
    onSuccess: async () => {
      setDeletingQuestion(null)
      toast.success('Soal berhasil dihapus.')
      await refresh()
    },
    onError: (err) => toast.error(err.message || 'Gagal menghapus soal.'),
  })

  const trackToneMap = useMemo(() => {
    const map = new Map<string, BadgeTone>()
    if (!activeTemplate) return map
    activeTemplate.tracks.forEach((track, idx) => {
      map.set(track.category, TRACK_TONES[idx % TRACK_TONES.length])
    })
    return map
  }, [activeTemplate])

  const filteredQuestions = useMemo(() => {
    if (!activeTemplate) return []
    const needle = search.trim().toLowerCase()
    return activeTemplate.questions.filter((q) => {
      if (trackFilter !== 'all' && q.category !== trackFilter) return false
      if (!needle) return true
      return (
        q.code.toLowerCase().includes(needle) ||
        q.text.toLowerCase().includes(needle) ||
        q.category.toLowerCase().includes(needle)
      )
    })
  }, [activeTemplate, trackFilter, search])

  const pageCount = Math.max(1, Math.ceil(filteredQuestions.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedQuestions = useMemo(
    () => filteredQuestions.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredQuestions, safePage, pageSize],
  )

  const handleSelectTemplate = (id: string) => {
    setSelectedTemplateId(id)
    setTrackFilter('all')
    setSearch('')
    setPage(1)
  }

  const handleSaveTemplate = async (values: TemplateFormValues, editing?: MasterQuestionTemplate | null) => {
    const parsedTracks = Array.from(
      new Set(
        values.tracksText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ).map((category) => {
      const existing = editing?.tracks.find((t) => t.category.toLowerCase() === category.toLowerCase())
      return existing ?? { category, profileName: category }
    })

    if (editing) {
      await questionTemplateService.update(editing.id, {
        programName: values.programName,
        tracks: parsedTracks,
      })
      toast.success(`Template "${values.programName}" diperbarui.`)
    } else {
      const created = await questionTemplateService.create({
        programName: values.programName,
        tracks: parsedTracks,
      })
      handleSelectTemplate(created.id)
      toast.success(`Template "${values.programName}" ditambahkan.`)
    }
    setTemplateEditor(undefined)
    await refresh()
  }

  const handleSaveQuestion = async (values: QuestionFormValues, editing?: MasterTemplateQuestion | null) => {
    if (!activeTemplate) return
    const payload = {
      category: values.category,
      text: values.text,
      weight: Math.round(values.weight * 10) / 10,
    }
    if (editing) {
      await questionTemplateService.updateQuestion(activeTemplate.id, editing.id, payload)
      toast.success(`Soal ${editing.code} diperbarui.`)
    } else {
      await questionTemplateService.createQuestion(activeTemplate.id, payload)
      toast.success('Soal ditambahkan.')
    }
    setQuestionEditor(undefined)
    await refresh()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bank Soal"
        description="Template contoh bank soal platform (skala jawaban 1–5)."
        actions={
          <>
            {activeTemplate ? (
              <Button variant="outline" onClick={() => setJsonPreviewOpen(true)}>
                <Code2 aria-hidden /> Format JSON
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setTemplateEditor(null)}>
              <Plus aria-hidden /> Template
            </Button>
            {activeTemplate ? (
              <Button onClick={() => setQuestionEditor(null)}>
                <Plus aria-hidden /> Tambah Soal
              </Button>
            ) : null}
          </>
        }
      />

      {templatesQuery.isLoading ? (
        <Card>
          <LoadingState label="Memuat template bank soal…" />
        </Card>
      ) : templatesQuery.isError ? (
        <Card>
          <ErrorState description="Template bank soal gagal dimuat." onRetry={() => void templatesQuery.refetch()} />
        </Card>
      ) : !activeTemplate ? (
        <Card>
          <EmptyState
            title="Belum ada template bank soal"
            description="Tambahkan template program akademik contoh pertama."
            action={
              <Button onClick={() => setTemplateEditor(null)}>
                <Plus aria-hidden /> Tambah Template
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-border p-4 sm:px-5">
            <FilterBar>
              <SearchInput
                key={activeTemplate.id}
                value={search}
                onChange={(val) => {
                  setSearch(val)
                  setPage(1)
                }}
                placeholder="Cari kode atau pertanyaan…"
              />

              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Pilih template program akademik"
                  value={activeTemplate.id}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.programName} ({tpl.questions.length})
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-10 shrink-0"
                  onClick={() => setTemplateEditor(activeTemplate)}
                  aria-label={`Ubah template ${activeTemplate.programName}`}
                  title="Ubah template"
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
                {templates.length > 1 ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="size-10 shrink-0 text-destructive hover:text-destructive"
                    onClick={() => setDeletingTemplate(activeTemplate)}
                    aria-label={`Hapus template ${activeTemplate.programName}`}
                    title="Hapus template"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                ) : null}
              </div>

              <select
                aria-label="Filter track peminatan"
                value={trackFilter}
                onChange={(e) => {
                  setTrackFilter(e.target.value)
                  setPage(1)
                }}
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
              >
                <option value="all">Semua Track</option>
                {activeTemplate.tracks.map((track) => (
                  <option key={track.key} value={track.category}>
                    {track.category}
                  </option>
                ))}
              </select>
            </FilterBar>
          </div>

          {!filteredQuestions.length ? (
            <EmptyState
              title={activeTemplate.questions.length ? 'Soal tidak ditemukan' : 'Belum ada soal'}
              description={
                activeTemplate.questions.length
                  ? 'Ubah kata kunci atau filter track.'
                  : `Tambahkan soal pertama untuk template ${activeTemplate.programName}.`
              }
              action={
                !activeTemplate.questions.length ? (
                  <Button onClick={() => setQuestionEditor(null)}>
                    <Plus aria-hidden /> Tambah Soal
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Kode</TableHead>
                    <TableHead className="w-36">Track</TableHead>
                    <TableHead>Pertanyaan</TableHead>
                    <TableHead className="w-20 text-right">Bobot</TableHead>
                    <TableHead className="w-32 text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedQuestions.map((question) => (
                    <TableRow key={question.id}>
                      <TableCell>
                        <code className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                          {question.code}
                        </code>
                      </TableCell>
                      <TableCell>
                        <Badge tone={trackToneMap.get(question.category) ?? 'neutral'}>{question.category}</Badge>
                      </TableCell>
                      <TableCell className="max-w-xl whitespace-normal leading-relaxed">{question.text}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{question.weight.toFixed(1)}</TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => setQuestionEditor(question)}>
                            Ubah
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingQuestion(question)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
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

      {questionEditor !== undefined && activeTemplate ? (
        <QuestionFormDialog
          question={questionEditor}
          tracks={activeTemplate.tracks.map((t) => t.category)}
          onClose={() => setQuestionEditor(undefined)}
          onSave={(values) => handleSaveQuestion(values, questionEditor)}
        />
      ) : null}

      {templateEditor !== undefined ? (
        <TemplateFormDialog
          template={templateEditor}
          onClose={() => setTemplateEditor(undefined)}
          onSave={(values) => handleSaveTemplate(values, templateEditor)}
        />
      ) : null}

      {activeTemplate ? (
        <JsonPreviewDialog open={jsonPreviewOpen} onOpenChange={setJsonPreviewOpen} template={activeTemplate} />
      ) : null}

      <ConfirmDialog
        open={!!deletingQuestion}
        onOpenChange={(open) => {
          if (!open) setDeletingQuestion(null)
        }}
        title={deletingQuestion ? `Hapus soal ${deletingQuestion.code}?` : 'Hapus soal?'}
        description={deletingQuestion?.text}
        confirmLabel="Hapus"
        variant="destructive"
        loading={deleteQuestionMutation.isPending}
        onConfirm={() => {
          if (deletingQuestion && activeTemplate) {
            deleteQuestionMutation.mutate({ templateId: activeTemplate.id, questionId: deletingQuestion.id })
          }
        }}
      />

      <ConfirmDialog
        open={!!deletingTemplate}
        onOpenChange={(open) => {
          if (!open) setDeletingTemplate(null)
        }}
        title={deletingTemplate ? `Hapus template ${deletingTemplate.programName}?` : 'Hapus template?'}
        description="Seluruh soal dalam template ini akan ikut dihapus dari database."
        confirmLabel="Hapus"
        variant="destructive"
        loading={deleteTemplateMutation.isPending}
        onConfirm={() => {
          if (deletingTemplate) deleteTemplateMutation.mutate(deletingTemplate.id)
        }}
      />
    </div>
  )
}

function QuestionFormDialog({
  question,
  tracks,
  onClose,
  onSave,
}: {
  question: MasterTemplateQuestion | null
  tracks: string[]
  onClose: () => void
  onSave: (values: QuestionFormValues) => Promise<void>
}) {
  const form = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    mode: 'onTouched',
    defaultValues: {
      category: question?.category ?? tracks[0] ?? '',
      text: question?.text ?? '',
      weight: question?.weight ?? 1.2,
    },
  })

  return (
    <FormDialog
      open
      title={question ? `Ubah Soal (${question.code})` : 'Tambah Soal'}
      description="Skala jawaban: 1 (Sangat Tidak Tertarik) s.d. 5 (Sangat Tertarik)."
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
      <FormField id="master-question-category" label="Track" required error={form.formState.errors.category?.message}>
        <select
          id="master-question-category"
          className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
          {...form.register('category')}
        >
          {tracks.map((track) => (
            <option key={track} value={track}>
              {track}
            </option>
          ))}
        </select>
      </FormField>

      <FormField id="master-question-text" label="Pertanyaan" required error={form.formState.errors.text?.message}>
        <Textarea id="master-question-text" rows={4} placeholder="Tulis pertanyaan skala 1–5…" {...form.register('text')} />
      </FormField>

      <FormField
        id="master-question-weight"
        label="Bobot (weight)"
        description="Rentang 0.5 – 3.0."
        required
        error={form.formState.errors.weight?.message}
      >
        <Input
          id="master-question-weight"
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

function TemplateFormDialog({
  template,
  onClose,
  onSave,
}: {
  template: MasterQuestionTemplate | null
  onClose: () => void
  onSave: (values: TemplateFormValues) => Promise<void>
}) {
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateFormSchema),
    mode: 'onTouched',
    defaultValues: {
      programName: template?.programName ?? '',
      tracksText: template ? template.tracks.map((t) => t.category).join(', ') : '',
    },
  })

  return (
    <FormDialog
      open
      title={template ? `Ubah Template — ${template.programName}` : 'Tambah Template Program'}
      submitLabel="Simpan"
      loading={form.formState.isSubmitting}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await onSave(values)
        } catch (err) {
          form.setError('root', { message: err instanceof Error ? err.message : 'Gagal menyimpan template.' })
        }
      })}
    >
      <FormField
        id="template-program-name"
        label="Program akademik"
        required
        error={form.formState.errors.programName?.message}
      >
        <Input id="template-program-name" placeholder="Mis. Akuntansi" {...form.register('programName')} />
      </FormField>

      <FormField
        id="template-tracks"
        label="Track peminatan"
        description="Pisahkan dengan koma (minimal 2 track)."
        required
        error={form.formState.errors.tracksText?.message}
      >
        <Input id="template-tracks" placeholder="Mis. Audit, Perpajakan" {...form.register('tracksText')} />
      </FormField>

      {form.formState.errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.root.message}
        </p>
      ) : null}
    </FormDialog>
  )
}

function JsonPreviewDialog({
  open,
  onOpenChange,
  template,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: MasterQuestionTemplate
}) {
  const [copied, setCopied] = useState(false)
  const jsonString = useMemo(
    () =>
      JSON.stringify(
        {
          questions: template.questions.map((q) => ({
            id: q.code,
            category: q.category,
            text: q.text,
            weight: q.weight,
          })),
          target_profiles: template.target_profiles ?? {},
        },
        null,
        2,
      ),
    [template],
  )

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString)
      setCopied(true)
      toast.success('JSON disalin.')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Gagal menyalin JSON.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Format JSON — {template.programName}</DialogTitle>
          <DialogDescription>
            Struktur <code>questions</code> dan <code>target_profiles</code> untuk Cosine Similarity.
          </DialogDescription>
        </DialogHeader>
        <pre className="max-h-[55vh] overflow-auto rounded-xl border border-border bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          {jsonString}
        </pre>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button type="button" onClick={() => void handleCopy()}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? 'Tersalin' : 'Salin JSON'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
