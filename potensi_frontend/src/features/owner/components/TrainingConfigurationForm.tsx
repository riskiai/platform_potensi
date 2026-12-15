import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { FormField } from '@/components/shared/FormField'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { env } from '@/lib/env'
import { trainingConfigSchema, type TrainingConfig } from '@/types/training'

interface Props {
  onStart: (config: TrainingConfig) => Promise<unknown>
  busy: boolean
}

export function TrainingConfigurationForm({ onStart, busy }: Props) {
  const form = useForm<TrainingConfig>({
    resolver: zodResolver(trainingConfigSchema),
    mode: 'onTouched',
    defaultValues: { datasetReference: '', treeCount: 100, evaluationPercent: 20 },
  })
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async config => {
    try {
      await onStart(config)
    } catch (error) {
      form.setError('root', { message: error instanceof Error ? error.message : 'Training gagal dimulai.' })
    }
  })

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-semibold">Konfigurasi Random Forest</h2>
      <form noValidate onSubmit={submit} className="mt-4 space-y-4">
        <fieldset disabled={busy || isSubmitting} className="grid gap-4 sm:grid-cols-2">
          <FormField id="training-dataset" label="Referensi dataset" required error={errors.datasetReference?.message} className="sm:col-span-2">
            <Input id="training-dataset" required placeholder="Mis. Dataset Informatika v1" {...form.register('datasetReference')} />
          </FormField>
          <FormField id="training-trees" label="Jumlah pohon" required error={errors.treeCount?.message} description="10–500 pohon.">
            <Input id="training-trees" type="number" min={10} max={500} step={1} required {...form.register('treeCount', { valueAsNumber: true })} />
          </FormField>
          <FormField id="training-evaluation" label="Data evaluasi (%)" required error={errors.evaluationPercent?.message} description="10–40% dari dataset.">
            <Input id="training-evaluation" type="number" min={10} max={40} step={1} required {...form.register('evaluationPercent', { valueAsNumber: true })} />
          </FormField>
        </fieldset>
        {errors.root && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
        <Button type="submit" disabled={busy} loading={isSubmitting}>{env.useMock ? 'Mulai simulasi' : 'Mulai training'}</Button>
      </form>
    </Card>
  )
}
