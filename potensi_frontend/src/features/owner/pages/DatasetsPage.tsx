import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/dialogs'
import { FormField } from '@/components/shared/FormField'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { env } from '@/lib/env'
import { datasetService, trackService } from '@/services/academic-program.service'
import { DATASET_COLUMNS, DATASET_PREVIEW_ROWS, DATASET_SIZE_LIMIT, type DatasetInput, type DatasetRow } from '@/types/dataset'
import { OwnerProgramWorkspace } from '../components/OwnerProgramWorkspace'
import { parseDataset } from '../lib/parseDataset'

const template = 'data:text/csv;charset=utf-8,' + encodeURIComponent(DATASET_COLUMNS.join(',') + '\r\n')

export function DatasetsPage() {
  return (
    <OwnerProgramWorkspace title="Dataset" unavailable="Pengunggahan dataset menunggu integrasi API dataset.">
      {(institutionId, programId) => (
        <DatasetWorkspace key={institutionId + ':' + programId} institutionId={institutionId} programId={programId} />
      )}
    </OwnerProgramWorkspace>
  )
}

function DatasetWorkspace({ institutionId, programId }: { institutionId: string; programId: string }) {
  const [preview, setPreview] = useState<DatasetInput | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [checking, setChecking] = useState(false)
  const [confirmedAction, setConfirmedAction] = useState<'replace' | 'remove' | null>(null)
  const client = useQueryClient()
  const datasetKey = ['dataset', institutionId, programId]
  const dataset = useQuery({ queryKey: datasetKey, queryFn: () => datasetService.get(institutionId, programId), retry: false })
  const tracks = useQuery({
    queryKey: ['academic-tracks', institutionId, programId],
    queryFn: () => trackService.list(institutionId, programId),
    retry: false,
  })
  const labels = tracks.data?.map(track => track.name) ?? []
  const mutation = useMutation({
    mutationFn: async (input: DatasetInput | null) => {
      if (input) return datasetService.save(institutionId, programId, input)
      await datasetService.remove(institutionId, programId)
      return null
    },
    onSuccess: result => {
      client.setQueryData(datasetKey, result)
      if (result) setPreview(null)
      setConfirmedAction(null)
      toast.success(
        result
          ? env.useMock ? 'Dataset demo tersimpan.' : 'Dataset berhasil disimpan.'
          : env.useMock ? 'Dataset demo dihapus.' : 'Dataset berhasil dihapus.',
      )
    },
    onError: error => toast.error(error instanceof Error ? error.message : 'Perubahan dataset gagal disimpan.'),
  })

  async function checkFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get('dataset-file')
    setPreview(null)
    setErrors([])
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.csv')) {
      setErrors(['Pilih file dengan ekstensi .csv.'])
      return
    }
    if (file.size > DATASET_SIZE_LIMIT) {
      setErrors(['Ukuran file melebihi batas maksimal 256 KB.'])
      return
    }
    setChecking(true)
    try {
      const result = parseDataset(await file.text(), labels)
      if (result.errors) setErrors(result.errors)
      else setPreview({ fileName: file.name, rows: result.rows })
    } catch {
      setErrors(['File gagal dibaca. Pilih ulang file CSV.'])
    } finally {
      setChecking(false)
    }
  }

  if (dataset.isPending || tracks.isPending) return <Card><LoadingState label="Memuat dataset dan jalur peminatan…" /></Card>
  if (dataset.isError || tracks.isError) {
    return <Card><ErrorState description="Dataset atau jalur peminatan gagal dimuat." onRetry={() => {
      void dataset.refetch()
      void tracks.refetch()
    }} /></Card>
  }

  const saved = dataset.data
  const hasOutdatedLabels = saved?.rows.some(row => !labels.includes(row.label))

  return (
    <div className="space-y-5">
      {env.useMock ? (
        <Alert variant="info"><FileSpreadsheet aria-hidden /><span>Mode demo. CSV diperiksa dan disimpan di browser untuk program yang dipilih.</span></Alert>
      ) : null}

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Unggah CSV</h2>
            <p className="mt-1 text-sm text-muted-foreground">Isi skor 1–5 dan label jalur peminatan. Ukuran file maksimal 256 KB.</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <a href={template} download="template-dataset-potensi.csv"><Download aria-hidden /> Unduh template</a>
          </Button>
        </div>
        {labels.length === 0 ? (
          <EmptyState compact title="Belum ada jalur peminatan" description="Admin Institusi perlu menambahkan jalur peminatan yang akan dipakai sebagai label dataset." />
        ) : (
          <form className="mt-4 space-y-3" onSubmit={checkFile} noValidate>
            <FormField id="dataset-file" label="File CSV" required description={'Label yang tersedia: ' + labels.join(', ')}>
              <Input id="dataset-file" name="dataset-file" type="file" accept=".csv,text/csv" aria-required="true"
                disabled={checking || mutation.isPending} onChange={() => { setErrors([]); setPreview(null) }}
                className="h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:font-medium file:text-primary" />
            </FormField>
            <Button type="submit" variant="outline" loading={checking} disabled={mutation.isPending}>Periksa file</Button>
            {errors.length > 0 && (
              <Alert variant="destructive">
                <ul className="list-disc space-y-1 pl-4">{errors.map(error => <li key={error}>{error}</li>)}</ul>
              </Alert>
            )}
          </form>
        )}
      </Card>

      {preview && (
        <Card className="overflow-hidden">
          <div className="space-y-3 p-5 sm:p-6">
            <Alert variant="success" role="status">{preview.rows.length} baris lolos validasi format dan label.</Alert>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold">Pratinjau CSV</h2>
                <p className="mt-1 wrap-anywhere text-sm text-muted-foreground">{preview.fileName}</p>
              </div>
              <Button loading={mutation.isPending} disabled={checking}
                onClick={() => saved ? setConfirmedAction('replace') : mutation.mutate(preview)}>Simpan dataset</Button>
            </div>
          </div>
          <DatasetPreview caption="Pratinjau file CSV" rows={preview.rows} />
        </Card>
      )}

      <Card className="overflow-hidden">
        {saved ? (
          <>
            <div className="space-y-3 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold">Dataset tersimpan</h2>
                  <p className="mt-1 wrap-anywhere text-sm text-muted-foreground">{saved.fileName} · {saved.rows.length} baris · {formatDateTime(saved.savedAt)}</p>
                </div>
                <Button variant="outline" size="sm" disabled={mutation.isPending} onClick={() => setConfirmedAction('remove')}>Hapus dataset</Button>
              </div>
              {hasOutdatedLabels && <Alert variant="warning">Label pada dataset tersimpan perlu disesuaikan dengan jalur peminatan saat ini.</Alert>}
            </div>
            <DatasetPreview caption="Pratinjau dataset tersimpan" rows={saved.rows} />
          </>
        ) : (
          <EmptyState compact icon={FileSpreadsheet} title="Belum ada dataset tersimpan" description="Periksa file CSV, lalu simpan dataset untuk program ini." />
        )}
      </Card>

      <ConfirmDialog open={confirmedAction !== null} onOpenChange={open => { if (!open) setConfirmedAction(null) }}
        title={confirmedAction === 'replace' ? 'Ganti dataset tersimpan?' : 'Hapus dataset tersimpan?'}
        description={saved?.fileName}
        confirmLabel={confirmedAction === 'replace' ? 'Ganti dataset' : 'Hapus dataset'}
        variant={confirmedAction === 'remove' ? 'destructive' : 'default'}
        loading={mutation.isPending}
        onConfirm={() => {
          if (confirmedAction === 'remove') mutation.mutate(null)
          if (confirmedAction === 'replace' && preview) mutation.mutate(preview)
        }} />
    </div>
  )
}

function DatasetPreview({ caption, rows }: { caption: string; rows: DatasetRow[] }) {
  const sample = rows.slice(0, DATASET_PREVIEW_ROWS)
  return (
    <>
      <Table containerProps={{ role: 'region', 'aria-label': caption, tabIndex: 0 }}>
        <TableCaption>{caption}</TableCaption>
        <TableHeader><TableRow>{DATASET_COLUMNS.map(column => <TableHead key={column}>{column}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {sample.map((row, index) => (
            <TableRow key={index}>
              {row.scores.map((score, column) => <TableCell key={DATASET_COLUMNS[column]}>{score}</TableCell>)}
              <TableCell>{row.label}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="px-5 py-3 text-xs text-muted-foreground">Menampilkan {sample.length} dari {rows.length} baris.</p>
    </>
  )
}
