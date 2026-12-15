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
import { buildRecommendationNarrative } from '../lib/recommendation-narrative'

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
  const recommendation = result?.recommendation

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hasil Asesmen"
        description={result?.assessmentName}
        actions={
          <Button asChild variant="outline">
            <Link to={ROUTES.participant.history}>
              <ArrowLeft aria-hidden /> Kembali ke riwayat
            </Link>
          </Button>
        }
      />

      {!available ? (
        <Card>
          <EmptyState
            title="Hasil belum tersedia"
            description="Hasil memerlukan akun peserta yang terhubung ke institusi."
          />
        </Card>
      ) : query.isPending ? (
        <Card>
          <LoadingState label="Memuat hasil asesmen…" />
        </Card>
      ) : query.isError ? (
        <Card>
          <ErrorState description="Hasil asesmen gagal dimuat." onRetry={() => void query.refetch()} />
        </Card>
      ) : !result ? (
        <Card>
          <EmptyState
            title="Pengiriman tidak ditemukan"
            description="Pilih pengiriman dari riwayat akun ini."
          />
        </Card>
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
                <dd className="mt-1 font-medium">
                  <time dateTime={result.submittedAt}>{formatDateTime(result.submittedAt)}</time>
                </dd>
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
              {recommendation?.algorithm ? <Badge>Metode: Cosine Similarity</Badge> : null}
            </div>

            {recommendation?.recommendedTrack
              ? (() => {
                  const runnerUp = Array.isArray(recommendation.scores) ? recommendation.scores[1] : undefined
                  const narrative =
                    recommendation.narrative ??
                    buildRecommendationNarrative({
                      recommendedTrack: recommendation.recommendedTrack,
                      confidencePercent: recommendation.matchPercentage ?? 0,
                      runnerUpTrack: runnerUp?.track,
                      runnerUpPercent: runnerUp?.percentage,
                    })
                  return (
                    <div className="rounded-xl border border-primary/25 bg-primary-soft/50 p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                            Peminatan paling sesuai
                          </p>
                          <p className="mt-1 font-heading text-2xl font-bold text-foreground">
                            {recommendation.recommendedTrack}
                          </p>
                        </div>
                        <Badge tone="primary">
                          Kecocokan {(recommendation.matchPercentage ?? 0).toFixed(1)}%
                        </Badge>
                      </div>
                      <div className="mt-3 space-y-1.5 border-t border-primary/15 pt-3 text-sm leading-relaxed">
                        <p className="text-foreground">{narrative.summary}</p>
                        <p className="text-muted-foreground">{narrative.guidance}</p>
                      </div>
                    </div>
                  )
                })()
              : (
                  <p className="text-sm text-muted-foreground">
                    Rekomendasi belum tersedia untuk pengiriman ini.
                  </p>
                )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Jawaban yang dikirim</h2>
            <ol className="mt-3 list-decimal divide-y divide-border pl-5">
              {result.answers.map((answer) => (
                <li key={answer.id} className="space-y-1 py-3">
                  <p className="whitespace-pre-wrap wrap-anywhere text-sm">{answer.text}</p>
                  <p className="text-sm font-medium text-primary">
                    {answer.score} · {assessmentScale.find((item) => item.score === answer.score)?.label}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </>
      )}
    </div>
  )
}
