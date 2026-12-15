import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Globe, Mail, Pencil, Phone, UserRound } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorState, LoadingState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useInstitutionSettings } from '../hooks/useInstitutionSettings'

export function InstitutionProfilePage() {
  const { user } = useAuth()
  const { available, query } = useInstitutionSettings(user?.institutionId ?? '')

  return (
    <div className="space-y-5">
      <PageHeader
        title="Profil Institusi"
        description="Informasi institusi, akun admin, dan kontak resmi."
        actions={
          available ? (
            <Button asChild variant="outline">
              <Link to={ROUTES.admin.settings}>
                <Pencil aria-hidden /> Ubah kontak
              </Link>
            </Button>
          ) : undefined
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Informasi institusi">
        <InfoCard icon={Building2} label="Nama Institusi">
          <span className="break-words">{user?.institutionName || 'Belum tersedia'}</span>
        </InfoCard>
        <InfoCard icon={UserRound} label="Nama Admin">
          <span className="break-words">{user?.name || 'Belum tersedia'}</span>
        </InfoCard>
        <InfoCard icon={Mail} label="Email Admin">
          <span className="break-all">{user?.email || 'Belum tersedia'}</span>
        </InfoCard>

        {available ? (
          query.isError ? (
            <Card className="md:col-span-2 xl:col-span-3">
              <ErrorState compact description="Kontak resmi institusi gagal dimuat." onRetry={() => void query.refetch()} />
            </Card>
          ) : query.isLoading ? (
            <Card className="md:col-span-2 xl:col-span-3">
              <LoadingState label="Memuat kontak resmi institusi…" />
            </Card>
          ) : (
            <>
              <InfoCard icon={Mail} label="Email Resmi Institusi">
                <span className="break-all">{query.data?.email || 'Belum diisi'}</span>
              </InfoCard>
              <InfoCard icon={Phone} label="Telepon">
                <span className="break-words">{query.data?.phone || 'Belum diisi'}</span>
              </InfoCard>
              <InfoCard icon={Globe} label="Situs Web">
                {query.data?.website ? (
                  <a
                    href={query.data.website}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-primary hover:underline"
                  >
                    {query.data.website}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Belum diisi</span>
                )}
              </InfoCard>
            </>
          )
        ) : null}
      </section>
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
