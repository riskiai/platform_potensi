import { ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

export function ParticipantAssessmentsPage() {
  const { query, available, unavailable } = useParticipantAssessments()

  return (
    <div className="space-y-5">
      <PageHeader title="Asesmen Saya" description="Asesmen peminatan yang dipublikasikan oleh institusimu." />
      {!available ? (
        <Card><EmptyState title="Data asesmen belum tersedia" description={unavailable} /></Card>
      ) : query.isPending ? (
        <Card><LoadingState label="Memuat daftar asesmen…" /></Card>
      ) : query.isError ? (
        <Card><ErrorState description="Daftar asesmen gagal dimuat." onRetry={() => void query.refetch()} /></Card>
      ) : query.data.length === 0 ? (
        <Card><EmptyState icon={ClipboardList} title="Belum ada asesmen" description="Asesmen akan muncul setelah dipublikasikan oleh admin institusi." /></Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map(assessment => (
            <li key={assessment.id}>
              <Card className="flex h-full flex-col items-start gap-4 p-5">
                <span className="rounded-lg bg-primary-soft p-2 text-primary"><ClipboardList className="size-5" aria-hidden /></span>
                <div className="min-w-0 grow">
                  <p className="wrap-anywhere text-sm text-muted-foreground">{assessment.programName}</p>
                  <h2 className="mt-1 wrap-anywhere font-semibold">{assessment.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{assessment.questionCount} pertanyaan</p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to={ROUTES.participant.assessments + '/' + encodeURIComponent(assessment.id)}
                    aria-label={'Lihat detail ' + assessment.name}>Lihat detail</Link>
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
