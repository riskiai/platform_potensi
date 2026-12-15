import { useState } from 'react'
import { ArrowLeft, Eye, Play } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { ParticipantAssessmentModal } from '../components/ParticipantAssessmentModal'
import { ParticipantResultModal } from '../components/ParticipantResultModal'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

export function ParticipantAssessmentDetailPage() {
  const { assessmentId } = useParams()
  const {
    query,
    available,
    institutionId,
    participantId,
    unavailable,
    assessments,
    refreshAll,
  } = useParticipantAssessments()

  const [modalOpen, setModalOpen] = useState(false)
  const [resultOpen, setResultOpen] = useState(false)

  const assessment = assessments.find((item) => item.id === assessmentId) ?? null
  const isCompleted = assessment?.attemptStatus === 'completed'
  const draftCount = assessment?.answeredCount ?? 0

  return (
    <div className="space-y-5">
      <PageHeader
        title={assessment?.name ?? 'Detail Asesmen'}
        description={assessment?.programName}
        actions={
          <Button asChild variant="outline">
            <Link to={ROUTES.participant.assessments}>
              <ArrowLeft aria-hidden /> Kembali ke daftar
            </Link>
          </Button>
        }
      />

      {!available ? (
        <Card>
          <EmptyState title="Data asesmen belum tersedia" description={unavailable} />
        </Card>
      ) : query.isPending || (query.isFetching && !assessment) ? (
        <Card>
          <LoadingState label="Memuat detail asesmen…" />
        </Card>
      ) : query.isError ? (
        <Card>
          <ErrorState description="Detail asesmen gagal dimuat." onRetry={() => void query.refetch()} />
        </Card>
      ) : !assessment ? (
        <Card>
          <EmptyState
            title="Asesmen tidak tersedia"
            description="Pilih asesmen yang sedang dipublikasikan oleh institusimu."
          />
        </Card>
      ) : (
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">{assessment.programName}</Badge>
            <Badge tone="neutral">{assessment.questionCount} pertanyaan</Badge>
            <StatusBadge
              status={isCompleted ? 'completed' : draftCount > 0 ? 'in_progress' : 'pending'}
              label={isCompleted ? 'Selesai' : draftCount > 0 ? `Draf (${draftCount})` : 'Belum dikerjakan'}
            />
          </div>

          <div>
            <h2 className="font-heading text-sm font-bold text-foreground">Petunjuk Asesmen</h2>
            <p className="mt-1.5 whitespace-pre-wrap wrap-anywhere text-sm text-muted-foreground">
              {assessment.instructions || 'Pilih tingkat ketertarikan Anda pada setiap pernyataan menggunakan skala 1–5.'}
            </p>
          </div>

          {isCompleted ? (
            <Button onClick={() => setResultOpen(true)}>
              <Eye aria-hidden /> Lihat Hasil Rekomendasi
            </Button>
          ) : assessment.questionCount > 0 ? (
            <Button onClick={() => setModalOpen(true)}>
              <Play aria-hidden /> {draftCount > 0 ? 'Lanjutkan Asesmen' : 'Mulai Kerjakan Asesmen'}
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              Admin Institusi belum menambahkan soal pada Bank Soal untuk program {assessment.programName}.
            </p>
          )}
        </Card>
      )}

      {assessment && modalOpen ? (
        <ParticipantAssessmentModal
          key={assessment.id}
          open={modalOpen}
          onOpenChange={setModalOpen}
          institutionId={institutionId}
          participantId={participantId}
          assessmentId={assessment.id}
          fallbackTitle={assessment.name}
          fallbackProgramName={assessment.programName}
          onSubmitted={refreshAll}
        />
      ) : null}

      <ParticipantResultModal
        open={resultOpen}
        onOpenChange={setResultOpen}
        institutionId={institutionId}
        participantId={participantId}
        assessmentId={assessment?.id ?? null}
      />
    </div>
  )
}
