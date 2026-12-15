import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Sparkles } from 'lucide-react'
import { ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import { LIKERT_SCALE } from '@/services/master-ml.service'
import { participantAssessmentService } from '@/services/participant-assessment.service'
import { buildRecommendationNarrative } from '../lib/recommendation-narrative'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  institutionId: string
  participantId: string
  assessmentId: string | null
}

const SCALE_LABEL = new Map<number, string>(LIKERT_SCALE.map((item) => [item.value, item.label]))

export function ParticipantResultModal({
  open,
  onOpenChange,
  institutionId,
  participantId,
  assessmentId,
}: Props) {
  const query = useQuery({
    queryKey: ['participant-result', institutionId, participantId, assessmentId ?? ''],
    queryFn: () =>
      participantAssessmentService.getResult({
        institutionId,
        participantId,
        assessmentId: assessmentId!,
      }),
    enabled: open && !!institutionId && !!participantId && !!assessmentId,
    retry: false,
  })

  const result = query.data
  const rec = result?.recommendation
  const recommendedTrack = rec?.recommendedTrack ?? null
  const matchPercentage = rec?.matchPercentage ?? 0
  const runnerUp = rec?.scores?.[1]
  const narrative = recommendedTrack
    ? rec?.narrative ??
      buildRecommendationNarrative({
        recommendedTrack,
        confidencePercent: matchPercentage,
        runnerUpTrack: runnerUp?.track,
        runnerUpPercent: runnerUp?.percentage,
      })
    : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2.5">
            <DialogTitle>{result?.assessmentName ?? 'Hasil Asesmen'}</DialogTitle>
            {result ? <StatusBadge status="completed" label="Selesai" /> : null}
          </div>
          {result ? (
            <DialogDescription>Dikirim pada {formatDateTime(result.submittedAt)}</DialogDescription>
          ) : null}
        </DialogHeader>

        {query.isLoading ? (
          <LoadingState label="Memuat hasil asesmen…" className="py-12" />
        ) : query.isError ? (
          <ErrorState description="Hasil asesmen gagal dimuat." onRetry={() => void query.refetch()} />
        ) : !result ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <p className="text-sm font-semibold text-foreground">Hasil asesmen tidak ditemukan.</p>
          </div>
        ) : (
          /* Layout Landscape 2 Kolom */
          <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
            {/* Kolom Kiri: Rekomendasi Utama + Narasi */}
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-primary/25 bg-primary-soft/45 p-5">
              {recommendedTrack && narrative ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase">
                      <Sparkles className="size-4" aria-hidden />
                      <span>Rekomendasi Peminatan Anda</span>
                    </div>
                    <Badge tone="primary">Kecocokan {matchPercentage.toFixed(1)}%</Badge>
                  </div>

                  <p className="font-heading text-3xl font-bold text-foreground">{recommendedTrack}</p>

                  <div className="space-y-2.5 border-t border-primary/15 pt-4 text-sm leading-relaxed text-foreground">
                    <p>{narrative.summary}</p>
                    <p className="text-muted-foreground">{narrative.guidance}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Rekomendasi belum tersedia untuk pengiriman ini.</p>
              )}

              <p className="flex items-center gap-1.5 border-t border-primary/15 pt-3 text-xs text-muted-foreground">
                <CheckCircle2 className="size-4 text-success-foreground" aria-hidden />
                {result.answers.length} pertanyaan terjawab
              </p>
            </div>

            {/* Kolom Kanan: Ringkasan Jawaban */}
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <h3 className="font-heading text-sm font-bold text-foreground">Ringkasan Jawaban</h3>
                <span className="text-xs text-muted-foreground tabular-nums">{result.answers.length} soal</span>
              </div>

              <ol className="max-h-[340px] divide-y divide-border overflow-y-auto pr-1">
                {result.answers.map((ans, index) => (
                  <li key={ans.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs leading-relaxed text-foreground">
                        <span className="mr-1.5 font-mono font-semibold text-muted-foreground">{index + 1}.</span>
                        {ans.text}
                      </p>
                      <Badge tone="primary" className="shrink-0 tabular-nums">
                        {ans.score} · {SCALE_LABEL.get(ans.score) ?? ''}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
