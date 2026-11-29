import { useState } from 'react'
import { SimpleBarChart } from '@/components/charts/Charts'
import { FormField } from '@/components/shared/FormField'
import { Alert } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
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
        <Alert variant="warning">Angka di bawah adalah contoh tampilan yang sama untuk semua versi demo. Metrik nyata menunggu hasil evaluasi dari backend/ML.</Alert>
        <SimpleBarChart data={demoEvaluationMetrics} xKey="metric" series={[{ key: 'percent', label: 'Contoh metrik (%)' }]}
          ariaLabel="Contoh metrik evaluasi dalam persen. Nilai tiap metrik tercantum di bawah grafik." />
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {demoEvaluationMetrics.map(item => (
            <div key={item.metric} className="rounded-xl border border-border p-4">
              <dt className="text-sm text-muted-foreground">{item.metric}</dt>
              <dd className="mt-1">
                <span className="block text-xl font-semibold tabular-nums">{item.percent}%</span>
                <span className="mt-1 block text-xs text-muted-foreground">{item.description}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}
