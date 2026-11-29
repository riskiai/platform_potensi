import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, LoadingState } from '@/components/shared/states'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { ROLE_LABEL } from '@/features/auth/lib/role-home'

export function ParticipantProfilePage() {
  const { user, status } = useAuth()

  return (
    <div className="space-y-5">
      <PageHeader title="Profil Peserta" />
      <Card className="overflow-hidden">
        {status === 'loading' ? (
          <LoadingState label="Memuat profil peserta…" />
        ) : !user ? (
          <EmptyState title="Profil belum tersedia" description="Masuk kembali untuk melihat informasi akunmu." />
        ) : (
          <>
            <div className="flex items-center gap-4 border-b border-border bg-surface-muted/50 p-5 sm:p-6">
              <span aria-hidden="true"><Avatar name={user.name} className="size-12" /></span>
              <h2 className="min-w-0 wrap-anywhere text-lg font-semibold">{user.name}</h2>
            </div>
            <dl className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
              <div>
                <dt className="text-sm text-muted-foreground">Email login</dt>
                <dd className="mt-1 wrap-anywhere font-medium">{user.email}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Institusi</dt>
                <dd className="mt-1 wrap-anywhere font-medium">{user.institutionName || 'Belum tercantum'}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Peran</dt>
                <dd className="mt-1 font-medium">{ROLE_LABEL[user.role]}</dd>
              </div>
            </dl>
          </>
        )}
      </Card>
    </div>
  )
}
