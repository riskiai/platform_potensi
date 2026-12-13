import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { participantAssessmentResultPath, ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { env } from '@/lib/env'
import { formatDateTime } from '@/lib/format'
import { participantAssessmentService } from '@/services/participant-assessment.service'

export function ParticipantAssessmentHistoryPage() {
  const { user } = useAuth()
  const participantId = user?.id ?? ''
  const institutionId = user?.institutionId ?? ''
  const available = !!participantId && !!institutionId
  const query = useQuery({
    queryKey: ['participant-history', institutionId, participantId],
    queryFn: () => participantAssessmentService.listHistory(institutionId, participantId),
    enabled: available,
    retry: false,
    refetchOnMount: 'always',
  })

  return (
    <div className="space-y-5">
      <PageHeader title="Riwayat Asesmen" description={env.useMock && available ? 'Pengiriman demo tersimpan di browser ini.' : undefined} />
      {!available ? (
        <Card><EmptyState title="Riwayat belum tersedia" description="Hubungi admin untuk menghubungkan akunmu dengan institusi." /></Card>
      ) : query.isPending ? (
        <Card><LoadingState label="Memuat riwayat pengiriman…" /></Card>
      ) : query.isError ? (
        <Card><ErrorState description="Riwayat pengiriman gagal dimuat." onRetry={() => void query.refetch()} /></Card>
      ) : query.data.length === 0 ? (
        <Card><EmptyState icon={History} title="Belum ada pengiriman" description="Riwayat akan terisi setelah kamu mengirim jawaban."
          action={<Button asChild variant="outline"><Link to={ROUTES.participant.assessments}>Lihat asesmen saya</Link></Button>} /></Card>
      ) : (
        <Card>
          <ol className="divide-y divide-border">
            {query.data.map((item: { assessmentId: string; assessmentName: string; submittedAt: string; answerCount: number; recommendation?: { recommendedTrack?: string | null; matchPercentage?: number } | null }) => {
              const rec = (item as { recommendation?: { recommendedTrack?: string | null; matchPercentage?: number } | null }).recommendation
              return (
                <li key={item.assessmentId} className="flex flex-wrap items-start justify-between gap-3 p-5 sm:p-6">
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="wrap-anywhere font-semibold">{item.assessmentName}</h2>
                    <p className="text-sm text-muted-foreground">
                      <time dateTime={item.submittedAt}>{formatDateTime(item.submittedAt)}</time>
                      {' · '}{item.answerCount} jawaban
                    </p>
                    {rec?.recommendedTrack && (
                      <div className="pt-0.5">
                        <Badge>Rekomendasi: {rec.recommendedTrack} ({rec.matchPercentage ?? 0}%)</Badge>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge status="completed" label="Terkirim" />
                    <Button asChild variant="outline" size="sm">
                      <Link to={participantAssessmentResultPath(item.assessmentId)} aria-label={'Lihat hasil ' + item.assessmentName}>Lihat hasil</Link>
                    </Button>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
    </div>
  )
}