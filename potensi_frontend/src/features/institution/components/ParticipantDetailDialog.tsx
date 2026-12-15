import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Building2, GraduationCap, Mail, Sparkles, UserRound } from 'lucide-react'
import { ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { participantService } from '@/services/participant.service'
import type { Participant, ParticipantRecommendationDetail } from '@/types/participant'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  institutionId: string
  participant: Participant
}

const EMPTY_RECS: ParticipantRecommendationDetail[] = []

export function ParticipantDetailDialog({
  open,
  onOpenChange,
  institutionId,
  participant,
}: Props) {
  const [selectedRecordId, setSelectedRecordId] = useState('')

  const query = useQuery({
    queryKey: ['participant-recommendations', institutionId, participant.id],
    queryFn: () => participantService.listRecommendations(institutionId, participant.id),
    enabled: open && !!institutionId && !!participant.id,
    retry: false,
  })

  const recommendations = query.data ?? EMPTY_RECS
  const activeRecord =
    recommendations.find((rec) => rec.id === selectedRecordId) ?? recommendations[0] ?? null

  const initials = participant.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Detail Peserta</DialogTitle>
          <DialogDescription>Informasi akun peserta dan hasil rekomendasi peminatan.</DialogDescription>
        </DialogHeader>

        {/* Layout Landscape 2 Kolom */}
        <div className="grid gap-6 md:grid-cols-[0.88fr_1.35fr]">
          {/* Kolom Kiri: Profil Peserta */}
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface-muted/40 p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {initials || <UserRound className="size-5" aria-hidden />}
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-heading text-base font-bold text-foreground">{participant.name}</h3>
                <div className="mt-1">
                  <StatusBadge status={participant.active ? 'active' : 'inactive'} />
                </div>
              </div>
            </div>

            <dl className="space-y-3 border-t border-border pt-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Email login</dt>
                  <dd className="break-all font-medium text-foreground">{participant.email}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <GraduationCap className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Program akademik</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {participant.academicProgramName ? (
                      <Badge tone="primary">{participant.academicProgramName}</Badge>
                    ) : (
                      <span className="text-muted-foreground">Belum diatur</span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">Institusi</dt>
                  <dd className="font-medium text-foreground">{participant.institutionName || '—'}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-auto grid grid-cols-2 gap-2 border-t border-border pt-4 text-center">
              <div className="rounded-lg bg-surface p-2.5">
                <p className="font-heading text-lg font-bold text-foreground tabular-nums">{recommendations.length}</p>
                <p className="text-[11px] text-muted-foreground">Riwayat Asesmen</p>
              </div>
              <div className="rounded-lg bg-surface p-2.5">
                <p className="truncate font-heading text-sm font-bold text-primary">
                  {activeRecord ? `${activeRecord.confidencePercent.toFixed(1)}%` : '—'}
                </p>
                <p className="text-[11px] text-muted-foreground">Skor Tertinggi</p>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Hasil Rekomendasi */}
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden />
                <h3 className="font-heading text-base font-bold text-foreground">Hasil Rekomendasi Peminatan</h3>
              </div>
              {activeRecord ? <Badge tone="info">{activeRecord.algorithm || 'Cosine Similarity'}</Badge> : null}
            </div>

            {query.isLoading ? (
              <LoadingState label="Memuat hasil rekomendasi…" className="py-10" />
            ) : query.isError ? (
              <ErrorState compact description="Hasil rekomendasi gagal dimuat." onRetry={() => void query.refetch()} />
            ) : !activeRecord || !activeRecord.recommendedTrack ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
                <p className="font-heading text-sm font-semibold text-foreground">Belum ada hasil rekomendasi</p>
                <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Hasil rekomendasi peminatan akan muncul di sini setelah peserta menyelesaikan asesmen yang ditugaskan.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-primary/25 bg-primary-soft/50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-primary uppercase">Rekomendasi Utama</p>
                      <p className="mt-0.5 font-heading text-xl font-bold text-foreground">
                        {activeRecord.recommendedTrack}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {activeRecord.assessmentName} · {formatDateTime(activeRecord.submittedAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-heading text-2xl font-bold text-primary tabular-nums">
                        {activeRecord.confidencePercent.toFixed(1)}%
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        {activeRecord.answeredCount}/{activeRecord.totalQuestions} soal terjawab
                      </p>
                    </div>
                  </div>
                </div>

                {activeRecord.scores.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase">Skor Kecocokan per Track</p>
                    {activeRecord.scores.map((item, idx) => (
                      <div key={item.trackName} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-foreground">{item.trackName}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            <strong className="text-foreground">{item.percent.toFixed(1)}%</strong> (cos {item.cosine.toFixed(3)})
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className={cn('h-full rounded-full transition-all', idx === 0 ? 'bg-primary' : 'bg-accent')}
                            style={{ width: `${Math.min(100, Math.max(0, item.percent))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {recommendations.length > 1 ? (
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase">Riwayat Lainnya</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recommendations.map((rec) => (
                        <Button
                          key={rec.id}
                          type="button"
                          size="sm"
                          variant={rec.id === activeRecord.id ? 'default' : 'outline'}
                          onClick={() => setSelectedRecordId(rec.id)}
                        >
                          {rec.recommendedTrack ?? rec.assessmentName} ({rec.confidencePercent.toFixed(0)}%)
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
