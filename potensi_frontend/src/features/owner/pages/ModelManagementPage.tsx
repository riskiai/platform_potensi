import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/dialogs'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDateTime } from '@/lib/format'
import { modelService } from '@/services/academic-program.service'
import type { ModelVersion } from '@/types/model-version'
import { ModelVersions } from '../components/ModelVersions'
import { OwnerProgramWorkspace } from '../components/OwnerProgramWorkspace'
import { ownerKeys } from '../lib/query-keys'

export function ModelManagementPage() {
  return (
    <OwnerProgramWorkspace title="Manajemen Model" unavailable="Daftar versi dan aktivasi model menunggu integrasi API dari tim backend/ML.">
      {(institutionId, programId) => (
        <ModelVersions institutionId={institutionId} programId={programId}>
          {versions => <ModelList institutionId={institutionId} programId={programId} versions={versions} />}
        </ModelVersions>
      )}
    </OwnerProgramWorkspace>
  )
}

interface Change {
  nextVersion: ModelVersion | null
  previousVersion?: ModelVersion
}

function ModelList({ institutionId, programId, versions }: { institutionId: string; programId: string; versions: ModelVersion[] }) {
  const [change, setChange] = useState<Change | null>(null)
  const client = useQueryClient()
  const queryKey = ownerKeys.modelVersions(institutionId, programId)
  const active = versions.find(version => version.active)
  const update = useMutation({
    mutationFn: ({ nextVersion, previousVersion }: Change) =>
      modelService.setActive(institutionId, programId, nextVersion?.id, previousVersion?.id),
    onSuccess: (updated, { nextVersion }) => {
      client.setQueryData(queryKey, updated)
      setChange(null)
      toast.success(nextVersion ? 'Versi model demo diaktifkan.' : 'Versi model demo dinonaktifkan.')
    },
    onError: error => {
      setChange(null)
      toast.error(error.message)
      void client.invalidateQueries({ queryKey })
    },
  })
  const actionLabel = change?.nextVersion ? 'Aktifkan' : 'Nonaktifkan'
  const affectedVersion = change?.nextVersion ?? change?.previousVersion

  return (
    <div className="space-y-5">
      <Alert>Aktivasi berlaku pada data demo di browser ini. Versi aktif produksi dikelola melalui API backend/ML.</Alert>
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold">Versi model</h2>
        <p className="mt-1 text-sm text-muted-foreground">{active ? 'Versi ' + active.version + ' aktif untuk program ini.' : 'Belum ada model aktif untuk program ini.'}</p>
        <ul className="mt-4 divide-y divide-border">
          {versions.map(version => (
            <li key={version.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
              <div className="min-w-0">
                <h3 className="font-semibold">Versi {version.version} · Random Forest</h3>
                <p className="mt-1 wrap-anywhere text-sm text-muted-foreground">{version.datasetReference}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <time dateTime={version.submittedAt}>{formatDateTime(version.submittedAt)}</time>
                  {' · '}{version.treeCount} pohon
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={version.active ? 'active' : 'inactive'} />
                <Button variant="outline" size="sm" disabled={update.isPending}
                  aria-label={(version.active ? 'Nonaktifkan' : 'Aktifkan') + ' versi ' + version.version}
                  onClick={() => setChange({ nextVersion: version.active ? null : version, previousVersion: active })}>
                  {version.active ? 'Nonaktifkan' : 'Aktifkan'}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <ConfirmDialog open={!!change} onOpenChange={open => { if (!open) setChange(null) }}
        title={affectedVersion ? actionLabel + ' versi ' + affectedVersion.version + '?' : 'Ubah status model?'}
        description={change?.nextVersion && change.previousVersion
          ? 'Versi ' + change.previousVersion.version + ' akan dinonaktifkan saat versi baru aktif.'
          : 'Perubahan berlaku untuk program yang dipilih dalam mode demo.'}
        confirmLabel={actionLabel} loading={update.isPending} variant={change?.nextVersion ? 'default' : 'destructive'}
        onConfirm={() => { if (change) update.mutate(change) }} />
    </div>
  )
}
