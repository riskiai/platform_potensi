import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

export function ParticipantAssessmentDetailPage() {
  const { assessmentId } = useParams()
  const { query, available, unavailable } = useParticipantAssessments()
  const assessment = query.data?.find(item => item.id === assessmentId)

  return (
    <div className="space-y-5">
      <PageHeader title={assessment?.name ?? 'Detail Asesmen'} description={assessment?.programName}
        actions={<Button asChild variant="outline"><Link to={ROUTES.participant.assessments}><ArrowLeft aria-hidden /> Kembali ke daftar</Link></Button>} />
      {!available ? (
        <Card><EmptyState title="Data asesmen belum tersedia" description={unavailable} /></Card>
      ) : query.isPending || (query.isFetching && !assessment) ? (
        <Card><LoadingState label="Memuat detail asesmen…" /></Card>
      ) : query.isError ? (
        <Card><ErrorState description="Detail asesmen gagal dimuat." onRetry={() => void query.refetch()} /></Card>
      ) : !assessment ? (
        <Card><EmptyState title="Asesmen tidak tersedia" description="Pilih asesmen yang sedang dipublikasikan oleh institusimu." /></Card>
      ) : (
        <Card className="space-y-4 p-5 sm:p-6">
          <p className="text-sm font-medium">{assessment.questionCount} pertanyaan</p>
          <div>
            <h2 className="font-semibold">Petunjuk asesmen</h2>
            <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm text-muted-foreground">{assessment.instructions || 'Admin belum menambahkan petunjuk.'}</p>
          </div>
          {assessment.questionCount > 0 ? (
            <Button asChild>
              <Link to={ROUTES.participant.assessments + '/' + encodeURIComponent(assessment.id) + '/isi'}>Buka form asesmen</Link>
            </Button>
          ) : <p className="text-sm text-muted-foreground">Admin belum menambahkan pertanyaan.</p>}
        </Card>
      )}
    </div>
  )
}
