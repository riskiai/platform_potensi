import { useState, type ReactNode } from 'react'
import { FormField } from '@/components/shared/FormField'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Card } from '@/components/ui/card'
import { ProgramPicker } from '@/features/institution/components/ProgramWorkspace'
import { programService } from '@/services/academic-program.service'
import { useTenants } from '../hooks/useOwnerData'

interface Props {
  title: string
  unavailable: string
  children: (institutionId: string, programId: string) => ReactNode
}

export function OwnerProgramWorkspace({ title, unavailable, children }: Props) {
  return (
    <div className="space-y-5">
      <PageHeader title={title} description="Kelola data berdasarkan institusi dan program akademik." />
      {programService.available ? (
        <InstitutionPicker unavailable={unavailable}>{children}</InstitutionPicker>
      ) : (
        <Card><EmptyState title="Data belum tersedia" description={unavailable} /></Card>
      )}
    </div>
  )
}

function InstitutionPicker({ unavailable, children }: Omit<Props, 'title'>) {
  const [institutionId, selectInstitution] = useState('')
  const tenants = useTenants()

  if (tenants.isPending) return <Card><LoadingState label="Memuat daftar institusi…" /></Card>
  if (tenants.isError) return <Card><ErrorState description="Daftar institusi gagal dimuat." onRetry={() => void tenants.refetch()} /></Card>
  if (!tenants.data.length) return <Card><EmptyState title="Belum ada institusi terdaftar" description="Institusi yang sudah disetujui akan muncul di sini." /></Card>

  const institution = tenants.data.find(tenant => tenant.id === institutionId)
  return (
    <div className="space-y-5">
      <FormField id="owner-institution" label="Institusi">
        <select id="owner-institution" className="h-11 w-full rounded-md border border-border bg-surface px-3 sm:max-w-sm"
          value={institution?.id ?? ''} onChange={event => selectInstitution(event.target.value)}>
          <option value="">Pilih institusi</option>
          {tenants.data.map(tenant => (
            <option key={tenant.id} value={tenant.id}>{tenant.name}{tenant.status === 'inactive' ? ' (Nonaktif)' : ''}</option>
          ))}
        </select>
      </FormField>
      {institution ? (
        <ProgramPicker key={institution.id} institutionId={institution.id} unavailable={unavailable}>{children}</ProgramPicker>
      ) : (
        <Card><EmptyState title="Pilih institusi" description="Pilih institusi untuk melihat daftar program dan data yang terkait." /></Card>
      )}
    </div>
  )
}
