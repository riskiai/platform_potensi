import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { env } from '@/lib/env'
import { modelService } from '@/services/academic-program.service'
import type { ModelVersion } from '@/types/model-version'

import { ownerKeys } from '../lib/query-keys'

interface Props {
  institutionId: string
  programId: string
  children: (versions: ModelVersion[]) => ReactNode
}

export function ModelVersions({ institutionId, programId, children }: Props) {
  const query = useQuery({
    queryKey: ownerKeys.modelVersions(institutionId, programId),
    queryFn: () => modelService.list(institutionId, programId),
    retry: false,
    refetchOnMount: 'always',
  })

  if (query.isPending) return <Card><LoadingState label="Memuat versi model…" /></Card>
  if (query.isError) {
    return <Card><ErrorState description="Versi model gagal dimuat." onRetry={() => void query.refetch()} /></Card>
  }
  if (!query.data.length) {
    return (
      <Card>
        <EmptyState
          title={env.useMock ? 'Belum ada versi model demo' : 'Belum ada versi model'}
          description={env.useMock ? 'Selesaikan satu simulasi Training Model untuk program ini.' : 'Jalankan satu sesi Training Model untuk membuat versi model pada program ini.'}
          action={<Button asChild variant="outline"><Link to={ROUTES.owner.training}>Buka Training Model</Link></Button>}
        />
      </Card>
    )
  }
  return children(query.data)
}
