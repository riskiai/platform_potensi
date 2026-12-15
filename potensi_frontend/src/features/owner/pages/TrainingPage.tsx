import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Cpu } from 'lucide-react'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { formatDateTime } from '@/lib/format'
import { env } from '@/lib/env'
import { trainingService } from '@/services/academic-program.service'
import type { TrainingConfig, TrainingRun } from '@/types/training'
import { OwnerProgramWorkspace } from '../components/OwnerProgramWorkspace'
import { TrainingConfigurationForm } from '../components/TrainingConfigurationForm'

export function TrainingPage() {
  return (
    <OwnerProgramWorkspace title="Training Model" unavailable="Status dan pengajuan training menunggu integrasi API dari tim backend/ML.">
      {(institutionId, programId) => (
        <TrainingWorkspace key={institutionId + ':' + programId} institutionId={institutionId} programId={programId} />
      )}
    </OwnerProgramWorkspace>
  )
}

function TrainingWorkspace({ institutionId, programId }: { institutionId: string; programId: string }) {
  const client = useQueryClient()
  const queryKey = ['training', institutionId, programId]
  const runs = useQuery({
    queryKey,
    queryFn: () => trainingService.list(institutionId, programId),
    retry: false,
    refetchInterval: ({ state }) => state.data?.some(run => run.status !== 'completed') ? 1_000 : false,
  })
  const start = useMutation({
    mutationFn: (config: TrainingConfig) => trainingService.start(institutionId, programId, config),
    onSuccess: data => {
      client.setQueryData(queryKey, data)
      toast.success(env.useMock ? 'Simulasi training masuk antrean.' : 'Training model berhasil dijalankan.')
    },
  })

  if (runs.isPending) return <Card><LoadingState label={env.useMock ? 'Memuat riwayat simulasi…' : 'Memuat riwayat training…'} /></Card>
  if (runs.isError) {
    return <Card><ErrorState description={env.useMock ? 'Riwayat simulasi gagal dimuat.' : 'Riwayat training gagal dimuat.'} onRetry={() => void runs.refetch()} /></Card>
  }

  const active = runs.data.find(run => run.status !== 'completed')

  return (
    <div className="space-y-5">
      {env.useMock ? (
        <Alert>
          <Cpu aria-hidden />
          <span>Mode demo. Referensi dataset dapat diisi tanpa unggah CSV. Progres simulasi tersimpan di browser.</span>
        </Alert>
      ) : null}
      <TrainingConfigurationForm onStart={start.mutateAsync} busy={!!active || start.isPending} />
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold">{env.useMock ? 'Riwayat simulasi' : 'Riwayat training'}</h2>
        {runs.data.length ? (
          <ul className="mt-3 divide-y divide-border">
            {runs.data.map(run => <TrainingRunItem key={run.id} run={run} />)}
          </ul>
        ) : <EmptyState compact title={env.useMock ? 'Belum ada simulasi' : 'Belum ada riwayat training'} description="Isi konfigurasi di atas untuk memulai training model." />}
      </Card>
    </div>
  )
}

function TrainingRunItem({ run }: { run: TrainingRun }) {
  const label = run.status === 'completed'
    ? (env.useMock ? 'Simulasi selesai' : 'Selesai')
    : run.status === 'pending'
      ? 'Dalam antrean'
      : (env.useMock ? 'Simulasi berjalan' : 'Sedang berjalan')

  return (
    <li className="space-y-3 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="wrap-anywhere text-sm font-semibold">{run.datasetReference}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatDateTime(run.submittedAt)} · {run.treeCount} pohon · {run.evaluationPercent}% data evaluasi
          </p>
        </div>
        <StatusBadge status={run.status} label={label} />
      </div>
      {run.status === 'in_progress' && (
        <div className="flex items-center gap-3">
          <progress className="h-2 flex-1 accent-primary" aria-label="Progres simulasi training" value={run.progress} max={100} />
          <span className="text-xs tabular-nums text-muted-foreground">{run.progress}%</span>
        </div>
      )}
    </li>
  )
}
