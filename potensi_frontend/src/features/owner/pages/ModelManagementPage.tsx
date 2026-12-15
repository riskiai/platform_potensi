import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Play, Plus, Trash2 } from 'lucide-react'
import { ConfirmDialog, FormDialog } from '@/components/shared/dialogs'
import { FilterBar, SearchInput } from '@/components/shared/FilterBar'
import { FormField } from '@/components/shared/FormField'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import {
  questionTemplateService,
  recommendationModelService,
  type MasterModelConfig,
  type MasterQuestionTemplate,
  type SimilarityFormula,
} from '@/services/master-ml.service'

const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_MODELS: MasterModelConfig[] = []
const EMPTY_TEMPLATES: MasterQuestionTemplate[] = []
const MODELS_QUERY_KEY = ['owner-recommendation-models'] as const

const modelFormSchema = z.object({
  name: z.string().trim().min(3, 'Minimal 3 karakter.').max(120, 'Maksimal 120 karakter.'),
  code: z.string().trim().min(2, 'Masukkan kode versi (mis. v1.1).').max(40, 'Maksimal 40 karakter.'),
  formula: z.enum(['weighted_cosine', 'standard_cosine']),
  minConfidenceGap: z
    .number('Masukkan batas selisih.')
    .min(0, 'Minimal 0%.')
    .max(30, 'Maksimal 30%.'),
  description: z.string().trim().max(500, 'Maksimal 500 karakter.'),
})
type ModelFormValues = z.infer<typeof modelFormSchema>

interface StatusChange {
  target: MasterModelConfig
  activate: boolean
}

export function ModelManagementPage() {
  const client = useQueryClient()
  const modelsQuery = useQuery({
    queryKey: MODELS_QUERY_KEY,
    queryFn: () => recommendationModelService.list(),
    retry: false,
  })
  const templatesQuery = useQuery({
    queryKey: ['owner-question-templates'],
    queryFn: () => questionTemplateService.list(),
    retry: false,
  })

  const models = modelsQuery.data ?? EMPTY_MODELS
  const templates = templatesQuery.data ?? EMPTY_TEMPLATES

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(5)

  const [statusChange, setStatusChange] = useState<StatusChange | null>(null)
  const [modelEditor, setModelEditor] = useState<MasterModelConfig | null | undefined>()
  const [deletingModel, setDeletingModel] = useState<MasterModelConfig | null>(null)
  const [simulatorOpen, setSimulatorOpen] = useState(false)

  const activeModel = useMemo(() => models.find((model) => model.active) ?? null, [models])
  const refresh = () => client.invalidateQueries({ queryKey: MODELS_QUERY_KEY })

  const statusMutation = useMutation({
    mutationFn: ({ target, activate }: StatusChange) => recommendationModelService.setStatus(target.id, activate),
    onSuccess: async (updatedList, { target, activate }) => {
      if (updatedList.length) client.setQueryData(MODELS_QUERY_KEY, updatedList)
      else await refresh()
      setStatusChange(null)
      toast.success(activate ? `Model "${target.name}" diaktifkan.` : `Model "${target.name}" dinonaktifkan.`)
    },
    onError: (err) => {
      setStatusChange(null)
      toast.error(err.message || 'Gagal mengubah status model.')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => recommendationModelService.remove(id),
    onSuccess: async () => {
      setDeletingModel(null)
      toast.success('Model berhasil dihapus.')
      await refresh()
    },
    onError: (err) => {
      setDeletingModel(null)
      toast.error(err.message || 'Gagal menghapus model.')
    },
  })

  const filteredModels = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return models.filter((model) => {
      if (statusFilter === 'active' && !model.active) return false
      if (statusFilter === 'inactive' && model.active) return false
      if (!needle) return true
      return (
        model.name.toLowerCase().includes(needle) ||
        model.code.toLowerCase().includes(needle) ||
        model.algorithm.toLowerCase().includes(needle)
      )
    })
  }, [models, search, statusFilter])

  const pageCount = Math.max(1, Math.ceil(filteredModels.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedModels = useMemo(
    () => filteredModels.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredModels, safePage, pageSize],
  )

  const handleSaveModel = async (values: ModelFormValues, editing?: MasterModelConfig | null) => {
    if (editing) {
      await recommendationModelService.update(editing.id, values)
      toast.success(`Model "${values.name}" diperbarui.`)
    } else {
      await recommendationModelService.create(values)
      toast.success(`Model "${values.name}" ditambahkan.`)
    }
    setModelEditor(undefined)
    await refresh()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Model"
        description="Data master konfigurasi algoritma rekomendasi (Cosine Similarity)."
        actions={
          <>
            <Button variant="outline" onClick={() => setSimulatorOpen(true)} disabled={!templates.length}>
              <Play aria-hidden /> Uji Model
            </Button>
            <Button onClick={() => setModelEditor(null)}>
              <Plus aria-hidden /> Tambah Model
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-b border-border p-4 sm:px-5">
          <FilterBar>
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val)
                setPage(1)
              }}
              placeholder="Cari nama atau kode versi…"
            />
            <select
              aria-label="Filter status model"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
                setPage(1)
              }}
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </FilterBar>
        </div>

        {modelsQuery.isLoading ? (
          <LoadingState label="Memuat daftar model…" />
        ) : modelsQuery.isError ? (
          <ErrorState description="Daftar model gagal dimuat." onRetry={() => void modelsQuery.refetch()} />
        ) : !filteredModels.length ? (
          <EmptyState
            title="Model tidak ditemukan"
            description="Ubah filter pencarian atau tambahkan konfigurasi model baru."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model</TableHead>
                  <TableHead className="w-40">Algoritma</TableHead>
                  <TableHead className="w-36">Pembobotan</TableHead>
                  <TableHead className="w-24">Skala</TableHead>
                  <TableHead className="w-28">Status</TableHead>
                  <TableHead className="w-56 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedModels.map((model) => (
                  <TableRow key={model.id}>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">{model.name}</span>
                        <code className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                          {model.code}
                        </code>
                      </div>
                    </TableCell>
                    <TableCell>{model.algorithm}</TableCell>
                    <TableCell>
                      <Badge tone={model.useWeights ? 'primary' : 'neutral'}>
                        {model.useWeights ? 'Aktif (weight)' : 'Standar (1.0)'}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {model.scaleMin}–{model.scaleMax}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={model.active ? 'active' : 'inactive'} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant={model.active ? 'outline' : 'default'}
                          onClick={() => setStatusChange({ target: model, activate: !model.active })}
                        >
                          {model.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setModelEditor(model)}>
                          Ubah
                        </Button>
                        {!model.active && models.length > 1 ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingModel(model)}
                            aria-label={`Hapus ${model.name}`}
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </Button>
                        ) : null}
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
                total={filteredModels.length}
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

      {modelEditor !== undefined ? (
        <ModelFormDialog
          model={modelEditor}
          onClose={() => setModelEditor(undefined)}
          onSave={(values) => handleSaveModel(values, modelEditor)}
        />
      ) : null}

      {simulatorOpen && templates.length ? (
        <SimulatorDialog
          open={simulatorOpen}
          onOpenChange={setSimulatorOpen}
          templates={templates}
          activeModel={activeModel}
        />
      ) : null}

      <ConfirmDialog
        open={!!statusChange}
        onOpenChange={(open) => {
          if (!open) setStatusChange(null)
        }}
        title={
          statusChange
            ? `${statusChange.activate ? 'Aktifkan' : 'Nonaktifkan'} ${statusChange.target.name}?`
            : 'Ubah status model?'
        }
        description={
          statusChange?.activate && activeModel && activeModel.id !== statusChange.target.id
            ? `Model "${activeModel.name}" (${activeModel.code}) akan dinonaktifkan.`
            : undefined
        }
        confirmLabel={statusChange?.activate ? 'Aktifkan' : 'Nonaktifkan'}
        variant={statusChange?.activate ? 'default' : 'destructive'}
        loading={statusMutation.isPending}
        onConfirm={() => {
          if (statusChange) statusMutation.mutate(statusChange)
        }}
      />

      <ConfirmDialog
        open={!!deletingModel}
        onOpenChange={(open) => {
          if (!open) setDeletingModel(null)
        }}
        title={deletingModel ? `Hapus ${deletingModel.name}?` : 'Hapus model?'}
        confirmLabel="Hapus"
        variant="destructive"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingModel) deleteMutation.mutate(deletingModel.id)
        }}
      />
    </div>
  )
}

function SimulatorDialog({
  open,
  onOpenChange,
  templates,
  activeModel,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  templates: MasterQuestionTemplate[]
  activeModel: MasterModelConfig | null
}) {
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')
  const template = useMemo(
    () => templates.find((t) => t.id === templateId) ?? templates[0],
    [templates, templateId],
  )
  const [preset, setPreset] = useState<string>(template?.tracks[0]?.category ?? 'neutral')

  const simulationQuery = useQuery({
    queryKey: ['owner-model-simulation', template?.id ?? '', activeModel?.id ?? '', preset],
    queryFn: () =>
      recommendationModelService.simulate({
        templateId: Number(template!.id),
        ...(activeModel ? { modelId: Number(activeModel.id) } : {}),
        presetCategory: preset,
      }),
    enabled: open && !!template && template.questions.length > 0,
    retry: false,
  })

  const rec = simulationQuery.data?.recommendation
  const scores = rec?.scores ?? []

  const switchTemplate = (nextId: string) => {
    setTemplateId(nextId)
    const next = templates.find((t) => t.id === nextId) ?? templates[0]
    setPreset(next?.tracks[0]?.category ?? 'neutral')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Uji Cepat Cosine Similarity</DialogTitle>
          <DialogDescription>
            Model aktif: <strong>{activeModel ? `${activeModel.name} (${activeModel.code})` : 'Weighted Cosine'}</strong>
          </DialogDescription>
        </DialogHeader>

        {template ? (
          <div className="space-y-4">
            {templates.length > 1 ? (
              <select
                aria-label="Pilih template uji"
                value={template.id}
                onChange={(e) => switchTemplate(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
              >
                {templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.programName} ({tpl.questions.length} soal)
                  </option>
                ))}
              </select>
            ) : null}

            <div className="flex flex-wrap gap-1.5">
              {template.tracks.map((track) => (
                <Button
                  key={track.key}
                  type="button"
                  size="sm"
                  variant={preset === track.category ? 'default' : 'outline'}
                  onClick={() => setPreset(track.category)}
                >
                  Cenderung {track.category}
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant={preset === 'neutral' ? 'default' : 'outline'}
                onClick={() => setPreset('neutral')}
              >
                Netral
              </Button>
            </div>

            {!template.questions.length ? (
              <p className="text-sm text-muted-foreground">Template ini belum memiliki soal untuk disimulasikan.</p>
            ) : simulationQuery.isLoading ? (
              <LoadingState label="Menghitung Cosine Similarity di backend…" className="py-6" />
            ) : simulationQuery.isError ? (
              <ErrorState compact description="Simulasi gagal dijalankan." onRetry={() => void simulationQuery.refetch()} />
            ) : rec ? (
              <div className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-4">
                {rec.recommendedTrack ? (
                  <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2.5">
                    <span className="text-xs font-semibold text-muted-foreground uppercase">Rekomendasi</span>
                    <span className="font-heading text-base font-bold text-primary">
                      {rec.recommendedTrack} ({(rec.matchPercentage ?? 0).toFixed(1)}%)
                    </span>
                  </div>
                ) : null}

                {scores.map((item, idx) => (
                  <div key={item.track} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{item.track}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        <strong className="text-foreground">{item.percentage.toFixed(1)}%</strong> (cos {item.similarity.toFixed(3)})
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface">
                      <div
                        className={cn('h-full rounded-full transition-all', idx === 0 ? 'bg-primary' : 'bg-accent')}
                        style={{ width: `${Math.min(100, Math.max(0, item.percentage))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ModelFormDialog({
  model,
  onClose,
  onSave,
}: {
  model: MasterModelConfig | null
  onClose: () => void
  onSave: (values: ModelFormValues) => Promise<void>
}) {
  const form = useForm<ModelFormValues>({
    resolver: zodResolver(modelFormSchema),
    mode: 'onTouched',
    defaultValues: {
      name: model?.name ?? '',
      code: model?.code ?? '',
      formula: (model?.formula ?? 'weighted_cosine') as SimilarityFormula,
      minConfidenceGap: model?.minConfidenceGap ?? 5,
      description: model?.description ?? '',
    },
  })

  return (
    <FormDialog
      open
      title={model ? `Ubah Model (${model.code})` : 'Tambah Model'}
      submitLabel="Simpan"
      loading={form.formState.isSubmitting}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await onSave(values)
        } catch (err) {
          form.setError('root', { message: err instanceof Error ? err.message : 'Gagal menyimpan model.' })
        }
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="model-name" label="Nama model" required error={form.formState.errors.name?.message}>
          <Input id="model-name" placeholder="Weighted Cosine Similarity" {...form.register('name')} />
        </FormField>
        <FormField id="model-code" label="Versi" required error={form.formState.errors.code?.message}>
          <Input id="model-code" placeholder="v1.1" {...form.register('code')} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="model-formula" label="Pembobotan" required error={form.formState.errors.formula?.message}>
          <select
            id="model-formula"
            className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
            {...form.register('formula')}
          >
            <option value="weighted_cosine">Aktif (pakai bobot soal)</option>
            <option value="standard_cosine">Standar (bobot setara 1.0)</option>
          </select>
        </FormField>
        <FormField id="model-gap" label="Selisih minimal (%)" required error={form.formState.errors.minConfidenceGap?.message}>
          <Input
            id="model-gap"
            type="number"
            min="0"
            max="30"
            step="1"
            {...form.register('minConfidenceGap', { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <FormField id="model-description" label="Catatan" error={form.formState.errors.description?.message}>
        <Textarea id="model-description" rows={3} placeholder="Opsional…" {...form.register('description')} />
      </FormField>

      {form.formState.errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {form.formState.errors.root.message}
        </p>
      ) : null}
    </FormDialog>
  )
}
