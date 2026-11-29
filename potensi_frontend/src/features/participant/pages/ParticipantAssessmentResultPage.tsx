import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { env } from '@/lib/env'
import { formatDateTime } from '@/lib/format'
import { participantAssessmentService } from '@/services/participant-assessment.service'
import { assessmentScale } from '../lib/assessment-scale'

export function ParticipantAssessmentResultPage() {
  const { assessmentId = '' } = useParams()
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const participantId = user?.id ?? ''
  const available = env.useMock && !!institutionId && !!participantId && !!assessmentId
  const query = useQuery({
    queryKey: ['participant-result', institutionId, participantId, assessmentId],
    queryFn: () => participantAssessmentService.getResult({ institutionId, participantId, assessmentId }),
    enabled: available,
    retry: false,
  })
  const result = query.data

  return (
    <div className="space-y-5">
      <PageHeader title="Hasil Asesmen" description={result?.assessmentName}
        actions={<Button asChild variant="outline"><Link to={ROUTES.participant.history}><ArrowLeft aria-hidden /> Kembali ke riwayat</Link></Button>} />
      {!available ? (
        <Card><EmptyState title="Hasil belum tersedia" description={env.useMock
          ? 'Hasil memerlukan akun peserta yang terhubung ke institusi.'
          : 'Hasil asesmen menunggu integrasi API peserta.'} /></Card>
      ) : query.isPending ? (
        <Card><LoadingState label="Memuat hasil asesmen…" /></Card>
      ) : query.isError ? (
        <Card><ErrorState description="Hasil asesmen gagal dimuat." onRetry={() => void query.refetch()} /></Card>
      ) : !result ? (
        <Card><EmptyState title="Pengiriman tidak ditemukan" description="Pilih pengiriman dari riwayat akun ini." /></Card>
      ) : (
        <>
          <Card className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">Ringkasan pengiriman demo</h2>
              <StatusBadge status="completed" label="Terkirim" />
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Waktu kirim</dt>
                <dd className="mt-1 font-medium"><time dateTime={result.submittedAt}>{formatDateTime(result.submittedAt)}</time></dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Jawaban tersimpan</dt>
                <dd className="mt-1 font-medium">{result.answers.length}</dd>
              </div>
            </dl>
          </Card>
          <Card className="space-y-2 p-5 sm:p-6">
            <h2 className="font-semibold">Rekomendasi peminatan</h2>
            <p className="text-sm text-muted-foreground">Rekomendasi belum tersedia. Hasil rekomendasi akan ditampilkan setelah integrasi backend.</p>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Jawaban yang dikirim</h2>
            <ol className="mt-3 list-decimal divide-y divide-border pl-5">
              {result.answers.map(answer => (
                <li key={answer.id} className="space-y-1 py-3">
                  <p className="whitespace-pre-wrap wrap-anywhere text-sm">{answer.text}</p>
                  <p className="text-sm font-medium text-primary">{answer.score} · {assessmentScale.find(item => item.score === answer.score)?.label}</p>
                </li>
              ))}
            </ol>
          </Card>
        </>
      )}
    </div>
  )
}
