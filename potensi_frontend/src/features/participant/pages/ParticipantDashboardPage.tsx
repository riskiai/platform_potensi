import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ClipboardList, Play, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatCard } from '@/components/shared/StatCard'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { formatDateTime } from '@/lib/format'
import type { PublishedAssessmentSummary } from '@/services/academic-program.service'
import { ParticipantAssessmentModal } from '../components/ParticipantAssessmentModal'
import { ParticipantResultModal } from '../components/ParticipantResultModal'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'
import { buildRecommendationNarrative } from '../lib/recommendation-narrative'

export function ParticipantDashboardPage() {
  const { user } = useAuth()
  const {
    available,
    institutionId,
    participantId,
    query,
    historyQuery,
    assessments,
    history,
    participantProgramName,
    refreshAll,
    unavailable,
  } = useParticipantAssessments()

  const [takingAssessment, setTakingAssessment] = useState<PublishedAssessmentSummary | null>(null)
  const [viewingResultId, setViewingResultId] = useState<string | null>(null)

  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [history],
  )
  const pendingAssessments = useMemo(
    () => assessments.filter((item) => item.attemptStatus !== 'completed'),
    [assessments],
  )
  const latestHistory = sortedHistory[0] ?? null
  const latestRec = latestHistory?.recommendation ?? null
  const latestNarrative = latestRec?.recommendedTrack
    ? latestRec.narrative ??
      buildRecommendationNarrative({
        recommendedTrack: latestRec.recommendedTrack,
        confidencePercent: latestRec.matchPercentage ?? 0,
        runnerUpTrack: latestRec.scores?.[1]?.track,
        runnerUpPercent: latestRec.scores?.[1]?.percentage,
      })
    : null

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Peserta"
        description={
          [user?.institutionName, participantProgramName].filter(Boolean).join(' · ') || undefined
        }
        actions={
          pendingAssessments[0] ? (
            <Button
              disabled={pendingAssessments[0].questionCount === 0}
              onClick={() => setTakingAssessment(pendingAssessments[0])}
            >
              <Play aria-hidden /> Kerjakan Asesmen
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link to={ROUTES.participant.assessments}>
                Lihat Asesmen Saya <ArrowRight aria-hidden />
              </Link>
            </Button>
          )
        }
      />

      {!available ? (
        <Card>
          <EmptyState compact title="Data asesmen belum tersedia" description={unavailable} />
        </Card>
      ) : query.isError ? (
        <Card>
          <ErrorState compact description="Data asesmen gagal dimuat." onRetry={() => void query.refetch()} />
        </Card>
      ) : (
        <>
          <section aria-label="Ringkasan peserta" className="grid gap-4 sm:grid-cols-3">
            <StatCard
              icon={ClipboardList}
              label="Asesmen Tersedia"
              value={assessments.length}
              accent="primary"
              loading={query.isPending}
              hint={
                pendingAssessments.length > 0
                  ? `${pendingAssessments.length} belum dikerjakan`
                  : 'Semua asesmen sudah selesai'
              }
            />
            <StatCard
              icon={CheckCircle2}
              label="Selesai Dikerjakan"
              value={sortedHistory.length}
              accent="accent"
              loading={historyQuery.isPending}
              hint={sortedHistory.length ? 'Tersimpan di riwayat' : 'Belum ada pengiriman'}
            />
            <StatCard
              icon={Sparkles}
              label="Rekomendasi Terakhir"
              value={latestRec?.recommendedTrack ?? '—'}
              accent="gold"
              loading={historyQuery.isPending}
              hint={
                latestRec?.recommendedTrack
                  ? `Kecocokan ${(latestRec.matchPercentage ?? 0).toFixed(1)}%`
                  : 'Kerjakan asesmen untuk melihat hasil'
              }
            />
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            {/* Asesmen Tersedia */}
            <Card className="flex flex-col p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-foreground">Asesmen Tersedia</h2>
                <Button asChild variant="ghost" size="sm">
                  <Link to={ROUTES.participant.assessments}>
                    Semua <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </div>

              {!pendingAssessments.length ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    {assessments.length ? 'Semua asesmen sudah selesai dikerjakan' : 'Belum ada asesmen aktif'}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {assessments.length
                      ? 'Lihat kembali hasil rekomendasi Anda di menu Riwayat Assessment.'
                      : 'Asesmen akan muncul setelah dipublikasikan oleh admin institusi.'}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {pendingAssessments.slice(0, 4).map((item) => {
                    const answeredCount = item.answeredCount ?? 0
                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{item.name}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {item.programName} · {item.questionCount} soal
                            {answeredCount > 0 ? ` · ${answeredCount} terjawab` : ''}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          disabled={item.questionCount === 0}
                          onClick={() => setTakingAssessment(item)}
                        >
                          {answeredCount > 0 ? 'Lanjutkan' : 'Kerjakan'}
                        </Button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            {/* Hasil Rekomendasi Terakhir */}
            <Card className="flex flex-col p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-foreground">Hasil Rekomendasi Terakhir</h2>
                {latestHistory ? (
                  <Button variant="ghost" size="sm" onClick={() => setViewingResultId(latestHistory.assessmentId)}>
                    Detail <ArrowRight aria-hidden />
                  </Button>
                ) : null}
              </div>

              {!latestHistory || !latestRec?.recommendedTrack ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm font-semibold text-foreground">Belum ada hasil rekomendasi</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Selesaikan asesmen yang tersedia untuk mendapatkan rekomendasi peminatan Cosine Similarity.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border border-primary/25 bg-primary-soft/50 p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-primary uppercase">Peminatan Direkomendasikan</p>
                        <p className="mt-0.5 font-heading text-xl font-bold text-foreground">
                          {latestRec.recommendedTrack}
                        </p>
                      </div>
                      <Badge tone="primary" className="text-sm">
                        {(latestRec.matchPercentage ?? 0).toFixed(1)}%
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {latestHistory.assessmentName} · {formatDateTime(latestHistory.submittedAt)}
                    </p>
                  </div>

                  {latestNarrative ? (
                    <div className="space-y-1.5 text-sm leading-relaxed">
                      <p className="text-foreground">{latestNarrative.summary}</p>
                      <p className="text-xs text-muted-foreground">{latestNarrative.guidance}</p>
                    </div>
                  ) : null}
                </div>
              )}
            </Card>
          </section>
        </>
      )}

      {takingAssessment ? (
        <ParticipantAssessmentModal
          key={takingAssessment.id}
          open={!!takingAssessment}
          onOpenChange={(open) => {
            if (!open) setTakingAssessment(null)
          }}
          institutionId={institutionId}
          participantId={participantId}
          assessmentId={takingAssessment.id}
          fallbackTitle={takingAssessment.name}
          fallbackProgramName={takingAssessment.programName}
          onSubmitted={refreshAll}
        />
      ) : null}

      <ParticipantResultModal
        open={!!viewingResultId}
        onOpenChange={(open) => {
          if (!open) setViewingResultId(null)
        }}
        institutionId={institutionId}
        participantId={participantId}
        assessmentId={viewingResultId}
      />
    </div>
  )
}
