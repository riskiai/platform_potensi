import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { formatDateTime } from '@/lib/format'
import { participantAssessmentService } from '@/services/participant-assessment.service'
import { assessmentScale } from '../lib/assessment-scale'

interface TrackScore {
  track: string
  similarity: number
  percentage: number
}

interface RecommendationPayload {
  algorithm?: string
  recommendedTrack?: string | null
  matchPercentage?: number
  scores?: TrackScore[]
}

export function ParticipantAssessmentResultPage() {
  const { assessmentId = '' } = useParams()
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const participantId = user?.id ?? ''
  const available = !!institutionId && !!participantId && !!assessmentId
  const query = useQuery({
    queryKey: ['participant-result', institutionId, participantId, assessmentId],
    queryFn: () => participantAssessmentService.getResult({ institutionId, participantId, assessmentId }),
    enabled: available,
    retry: false,
  })
  const result = query.data
  const recommendation = (result as { recommendation?: RecommendationPayload | null } | null)?.recommendation

  return (
    <div className="space-y-5">
      <PageHeader title="Hasil Asesmen" description={result?.assessmentName}
        actions={<Button asChild variant="outline"><Link to={ROUTES.participant.history}><ArrowLeft aria-hidden /> Kembali ke riwayat</Link></Button>} />
      {!available ? (
        <Card><EmptyState title="Hasil belum tersedia" description="Hasil memerlukan akun peserta yang terhubung ke institusi." /></Card>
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
              <h2 className="font-semibold">Ringkasan pengiriman</h2>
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

          <Card className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden />
                <h2 className="font-semibold">Rekomendasi peminatan</h2>
              </div>
              {recommendation?.algorithm && (
                <Badge>Metode: Cosine Similarity</Badge>
              )}
            </div>

            {recommendation?.recommendedTrack ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-primary/25 bg-primary-soft/50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Peminatan paling sesuai</p>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xl font-bold text-primary">{recommendation.recommendedTrack}</p>
                    <p className="text-sm font-semibold text-primary">Tingkat kecocokan {recommendation.matchPercentage ?? 0}%</p>
                  </div>
                </div>

                {Array.isArray(recommendation.scores) && recommendation.scores.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-muted-foreground">Perbandingan skor per peminatan</p>
                    <ul className="space-y-2.5">
                      {recommendation.scores.map(item => (
                        <li key={item.track} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium">{item.track}</span>
                            <span className="text-muted-foreground">{item.percentage}% (skor {item.similarity.toFixed(2)})</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${Math.max(0, Math.min(100, item.percentage))}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Rekomendasi belum tersedia untuk pengiriman ini.</p>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Jawaban yang dikirim</h2>
            <ol className="mt-3 list-decimal divide-y divide-border pl-5">
              {result.answers.map((answer: { id: string; text: string; score: number }) => (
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