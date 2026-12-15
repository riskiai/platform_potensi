import { useState } from 'react'
import { SimpleBarChart } from '@/components/charts/Charts'
import { FormField } from '@/components/shared/FormField'
import { EmptyState } from '@/components/shared/states'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { env } from '@/lib/env'
import { formatDateTime } from '@/lib/format'
import { demoEvaluationMetrics } from '@/mocks/fixtures/evaluation'
import type { ModelVersion } from '@/types/model-version'
import { ModelVersions } from '../components/ModelVersions'
import { OwnerProgramWorkspace } from '../components/OwnerProgramWorkspace'

export function ModelEvaluationPage() {
  return (
    <OwnerProgramWorkspace title="Evaluasi Model" unavailable="Metrik evaluasi menunggu integrasi API dari tim backend/ML.">
      {(institutionId, programId) => (
        <ModelVersions institutionId={institutionId} programId={programId}>
          {versions => <EvaluationPanel versions={versions} />}
        </ModelVersions>
      )}
    </OwnerProgramWorkspace>
  )
}

function EvaluationPanel({ versions }: { versions: ModelVersion[] }) {
  const [selectedId, setSelectedId] = useState('')
  const version = versions.find(item => item.id === selectedId) ?? versions[0]!
  const hasRealMetrics = !env.useMock && Array.isArray(version.metrics) && version.metrics.length > 0
  const metrics = hasRealMetrics ? version.metrics! : env.useMock ? demoEvaluationMetrics : []

  return (
    <div className="space-y-5">
      <FormField id="evaluation-model" label="Versi model">
        <select id="evaluation-model" value={version.id} onChange={event => setSelectedId(event.target.value)}
          className="h-11 w-full rounded-md border border-border bg-surface px-3 sm:max-w-sm">
          {versions.map(item => <option key={item.id} value={item.id}>Versi {item.version} · {item.datasetReference}</option>)}
        </select>
      </FormField>
      <Card className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Versi {version.version} · Random Forest</h2>
          <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(version.submittedAt)} · {version.treeCount} pohon · {version.evaluationPercent}% data evaluasi</p>
        </div>
        {env.useMock ? (
          <Alert variant="warning">Mode demo. Angka di bawah adalah contoh tampilan yang sama untuk semua versi demo.</Alert>
        ) : null}
        {metrics.length > 0 ? (
          <>
            <SimpleBarChart
              data={metrics}
              xKey="metric"
              series={[{ key: 'percent', label: env.useMock ? 'Contoh metrik (%)' : 'Metrik evaluasi (%)' }]}
              ariaLabel="Metrik evaluasi model dalam persen. Nilai tiap metrik tercantum di bawah grafik."
            />
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map(item => (
                <div key={item.metric} className="rounded-xl border border-border p-4">
                  <dt className="text-sm text-muted-foreground">{item.metric}</dt>
                  <dd className="mt-1">
                    <span className="block text-xl font-semibold tabular-nums">{item.percent}%</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{item.description}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <EmptyState compact title="Metrik evaluasi belum tersedia" description="Versi model ini belum memiliki data evaluasi dari server." />
        )}
      </Card>
    </div>
  )
}
