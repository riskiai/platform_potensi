import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ConfirmDialog } from '@/components/shared/dialogs'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorState, LoadingState, SuccessState } from '@/components/shared/states'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { participantAssessmentResultPath, ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { env } from '@/lib/env'
import { formatDateTime } from '@/lib/format'
import { participantAssessmentService } from '@/services/participant-assessment.service'

import { assessmentScale } from '../lib/assessment-scale'

export function ParticipantAssessmentFormPage() {
  const { assessmentId } = useParams()
  const { user } = useAuth()
  if (!env.useMock || !user?.institutionId || !assessmentId) {
    return (
      <>
        <PageHeader title="Isi Asesmen" />
        <Card><EmptyState title="Form asesmen belum tersedia" description={env.useMock
          ? 'Akun atau asesmen belum terhubung ke institusi.'
          : 'Pengisian asesmen institusi menunggu integrasi API peserta.'}
          action={<Button asChild variant="outline"><Link to={ROUTES.participant.assessments}>Kembali ke daftar</Link></Button>} /></Card>
      </>
    )
  }

  const scope = { assessmentId, participantId: user.id, institutionId: user.institutionId }
  return <AssessmentForm key={JSON.stringify(scope)} scope={scope} />
}

function AssessmentForm({ scope }: { scope: Parameters<typeof participantAssessmentService.load>[0] }) {
  const [position, setPosition] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const [pendingScore, setPendingScore] = useState<number | null>(null)
  const client = useQueryClient()
  const queryKey = ['participant-attempt', scope.institutionId, scope.participantId, scope.assessmentId]
  const query = useQuery({
    queryKey,
    queryFn: () => participantAssessmentService.load(scope),
    retry: false,
    refetchOnMount: 'always',
  })
  const save = useMutation({
    mutationFn: ({ id, text, score }: { id: string; text: string; score: number }) =>
      participantAssessmentService.save(scope, id, text, score),
    onSuccess: data => client.setQueryData(queryKey, data),
    onSettled: () => setPendingScore(null),
  })
  const submit = useMutation({
    mutationFn: () => participantAssessmentService.submit(scope),
    onSuccess: data => {
      client.setQueryData(queryKey, data)
      setConfirm(false)
    },
  })

  const data = query.data
  const total = data?.assessment.questions.length ?? 0
  const answered = Object.keys(data?.answers ?? {}).length
  const index = Math.min(position, Math.max(total - 1, 0))
  const question = data?.assessment.questions[index]
  const selectedScore = pendingScore ?? (question && data?.answers[question.id]?.score)
  const detailPath = ROUTES.participant.assessments + '/' + encodeURIComponent(scope.assessmentId)
  const busy = pendingScore !== null || save.isPending || submit.isPending || query.isFetching

  return (
    <div className="space-y-5">
      <PageHeader title={data?.assessment.name ?? 'Isi Asesmen'}
        actions={<Button asChild variant="outline"><Link to={detailPath}><ArrowLeft aria-hidden /> Kembali ke detail</Link></Button>} />

      {query.isPending ? (
        <Card><LoadingState label="Memuat pertanyaan…" /></Card>
      ) : query.isError ? (
        <Card><ErrorState description="Form atau draf gagal dimuat." onRetry={() => void query.refetch()} /></Card>
      ) : !data ? (
        <Card><EmptyState title="Asesmen tidak tersedia" description="Buka asesmen yang sedang dipublikasikan oleh institusimu." /></Card>
      ) : data.submittedAt ? (
        <Card><SuccessState title="Jawaban demo terkirim"
          description={answered + ' jawaban tersimpan di browser pada ' + formatDateTime(data.submittedAt) + '.'}
          action={<div className="flex flex-wrap justify-center gap-2">
            <Button asChild><Link to={participantAssessmentResultPath(scope.assessmentId)}>Lihat hasil</Link></Button>
            <Button asChild variant="outline"><Link to={ROUTES.participant.history}>Lihat riwayat</Link></Button>
          </div>} /></Card>
      ) : !question ? (
        <Card><EmptyState title="Belum ada pertanyaan" description="Admin institusimu belum menambahkan soal." /></Card>
      ) : (
        <>
          <Alert>Mode demo. Draf dan jawaban tersimpan di browser ini.</Alert>
          <Card className="space-y-5 p-5 sm:p-6">
            <div className="space-y-2">
              <p className="text-sm font-medium" role="status">{answered} dari {total} pertanyaan terjawab</p>
              <progress aria-label="Progres jawaban" value={answered} max={total} className="h-2 w-full accent-primary" />
            </div>

            <fieldset disabled={busy} className="space-y-2">
              <legend className="mb-3 w-full wrap-anywhere font-semibold">
                <span className="mb-1 block text-sm font-medium text-muted-foreground">Soal {index + 1} dari {total}</span>
                {question.text}
              </legend>
              {assessmentScale.map(({ score, label }) => (
                <label key={score} className="flex items-center gap-3 rounded-md border border-border px-3 py-2.5 text-sm has-checked:border-primary has-checked:bg-primary-soft">
                  <input name={'answer-' + question.id} type="radio" value={score}
                    className="size-4 shrink-0 accent-primary"
                    checked={selectedScore === score}
                    onChange={() => {
                      setPendingScore(score)
                      save.mutate({ id: question.id, text: question.text, score })
                    }} />
                  <span>{score} · {label}</span>
                </label>
              ))}
            </fieldset>
            {save.isError && <Alert variant="destructive">{save.error.message}</Alert>}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy || index === 0} onClick={() => setPosition(index - 1)}>Sebelumnya</Button>
                <Button variant="outline" disabled={busy || index + 1 === total} onClick={() => setPosition(index + 1)}>Berikutnya</Button>
              </div>
              <Button disabled={busy || answered !== total} onClick={() => { submit.reset(); setConfirm(true) }}>Kirim jawaban</Button>
            </div>
            {answered !== total && <p className="text-sm text-muted-foreground">Jawab semua soal untuk mengaktifkan tombol kirim.</p>}
          </Card>
          <ConfirmDialog open={confirm} onOpenChange={setConfirm} title="Kirim jawaban asesmen?" confirmLabel="Kirim jawaban"
            description={submit.isError ? submit.error.message : 'Setelah dikirim, jawaban demo ini dikunci.'}
            loading={submit.isPending} onConfirm={() => submit.mutate()} />
        </>
      )}
    </div>
  )
}
