import { ArrowRight, ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatCard } from '@/components/shared/StatCard'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

export function ParticipantDashboardPage() {
  const { user } = useAuth()
  const { query, available, unavailable } = useParticipantAssessments()

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard Peserta" description={user?.institutionName} />
      <Card className="space-y-3 bg-primary p-6 text-primary-foreground sm:p-8">
        <h2 className="wrap-anywhere text-xl font-semibold sm:text-2xl">Selamat datang, {user?.name}</h2>
        <p className="text-sm">Lihat asesmen peminatan yang dipublikasikan oleh institusimu.</p>
        <Button asChild variant="outline" className="text-foreground">
          <Link to={ROUTES.participant.assessments}>Lihat asesmen saya <ArrowRight aria-hidden /></Link>
        </Button>
      </Card>
      {!available ? (
        <Card><EmptyState compact title="Data asesmen belum tersedia" description={unavailable} /></Card>
      ) : query.isError ? (
        <Card><ErrorState compact description="Jumlah asesmen gagal dimuat." onRetry={() => void query.refetch()} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard icon={ClipboardList} label="Asesmen dipublikasikan" value={query.data?.length ?? 0}
            loading={query.isPending} hint={query.data?.length === 0 ? 'Institusimu belum mempublikasikan asesmen.' : undefined} />
        </div>
      )}
    </div>
  )
}
