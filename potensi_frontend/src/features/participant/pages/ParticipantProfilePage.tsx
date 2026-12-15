import type { ReactNode } from 'react'
import { Building2, GraduationCap, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState, LoadingState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { ROLE_LABEL } from '@/features/auth/lib/role-home'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

export function ParticipantProfilePage() {
  const { user, status } = useAuth()
  const { participantProgramName } = useParticipantAssessments()

  return (
    <div className="space-y-5">
      <PageHeader title="Profil Peserta" description="Informasi akun peserta dan program akademik Anda." />

      {status === 'loading' ? (
        <Card>
          <LoadingState label="Memuat profil peserta…" />
        </Card>
      ) : !user ? (
        <Card>
          <EmptyState title="Profil belum tersedia" description="Masuk kembali untuk melihat informasi akunmu." />
        </Card>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Informasi profil peserta">
          <InfoCard icon={UserRound} label="Nama Peserta">
            <span className="break-words">{user.name}</span>
          </InfoCard>
          <InfoCard icon={Mail} label="Email Login">
            <span className="break-all">{user.email}</span>
          </InfoCard>
          <InfoCard icon={Building2} label="Institusi">
            <span className="break-words">{user.institutionName || 'Belum tercantum'}</span>
          </InfoCard>
          <InfoCard icon={GraduationCap} label="Program Akademik">
            {participantProgramName ? (
              <Badge tone="primary">{participantProgramName}</Badge>
            ) : (
              <span className="text-muted-foreground">Belum diatur</span>
            )}
          </InfoCard>
          <InfoCard icon={ShieldCheck} label="Peran">
            <span>{ROLE_LABEL[user.role]}</span>
          </InfoCard>
          <InfoCard icon={ShieldCheck} label="Status Akun">
            <StatusBadge status="active" />
          </InfoCard>
        </section>
      )}
    </div>
  )
}

function InfoCard({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Building2
  label: string
  children: ReactNode
}) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="mt-1 text-sm font-semibold text-foreground">{children}</div>
      </div>
    </Card>
  )
}
