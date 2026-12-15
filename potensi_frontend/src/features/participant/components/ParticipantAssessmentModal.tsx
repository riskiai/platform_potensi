import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ChevronLeft, ChevronRight, Send, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { ErrorState, LoadingState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LIKERT_SCALE } from '@/services/master-ml.service'
import {
  participantAssessmentService,
  type LoadedAttempt,
} from '@/services/participant-assessment.service'
import { cn } from '@/lib/utils'
import { buildRecommendationNarrative } from '../lib/recommendation-narrative'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  institutionId: string
  participantId: string
  assessmentId: string
  fallbackTitle?: string
  fallbackProgramName?: string
  onSubmitted?: () => Promise<void> | void
}

const QUESTIONS_PER_STEP = 5

export function ParticipantAssessmentModal({
  open,
  onOpenChange,
  institutionId,
  participantId,
  assessmentId,
  fallbackTitle,
  fallbackProgramName,
  onSubmitted,
}: Props) {
  const queryClient = useQueryClient()
  const scope = useMemo(
    () => ({ institutionId, participantId, assessmentId }),
    [institutionId, participantId, assessmentId],
  )

  const attemptQuery = useQuery({
    queryKey: ['participant-attempt', institutionId, participantId, assessmentId],
    queryFn: () => participantAssessmentService.load(scope),
    enabled: open && !!institutionId && !!participantId && !!assessmentId,
    retry: false,
  })

  const [step, setStep] = useState(0)
  const [localDrafts, setLocalDrafts] = useState<Record<string, number>>({})
  const [submittedAttempt, setSubmittedAttempt] = useState<LoadedAttempt | null>(null)

  const loaded = submittedAttempt ?? attemptQuery.data ?? null
  const assessment = loaded?.assessment ?? null
  const questions = useMemo(() => assessment?.questions ?? [], [assessment])

  // Gabungkan draf dari server dengan perubahan lokal terbaru
  const effectiveAnswers = useMemo<Record<string, number>>(() => {
    const merged: Record<string, number> = {}
    if (loaded?.answers) {
      for (const [qId, ans] of Object.entries(loaded.answers)) {
        if (typeof ans?.score === 'number') merged[qId] = ans.score
      }
    }
    return { ...merged, ...localDrafts }
  }, [loaded, localDrafts])

  const totalSteps = Math.max(1, Math.ceil(questions.length / QUESTIONS_PER_STEP))
  const safeStep = Math.min(step, totalSteps - 1)
  const visibleQuestions = useMemo(
    () => questions.slice(safeStep * QUESTIONS_PER_STEP, (safeStep + 1) * QUESTIONS_PER_STEP),
    [questions, safeStep],
  )

  const answeredCount = useMemo(
    () => questions.filter((q) => typeof effectiveAnswers[q.id] === 'number').length,
    [questions, effectiveAnswers],
  )
  const allAnswered = questions.length > 0 && answeredCount === questions.length
  const progressPercent = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0

  const saveAnswerMutation = useMutation({
    mutationFn: ({ questionId, text, score }: { questionId: string; text: string; score: number }) =>
      participantAssessmentService.save(scope, questionId, text, score),
    onSuccess: (updated) => {
      queryClient.setQueryData(['participant-attempt', institutionId, participantId, assessmentId], updated)
      void queryClient.invalidateQueries({ queryKey: ['participant-assessments', institutionId] })
    },
    onError: (err) => toast.error(err.message || 'Gagal menyimpan draf jawaban.'),
  })

  const submitMutation = useMutation({
    mutationFn: () => participantAssessmentService.submit(scope, effectiveAnswers),
    onSuccess: async (result) => {
      setSubmittedAttempt(result)
      toast.success('Jawaban berhasil dikirim. Hasil rekomendasi sudah tersedia.')
      if (onSubmitted) await onSubmitted()
    },
    onError: (err) => toast.error(err.message || 'Gagal mengirim jawaban.'),
  })

  const handleSelectOption = (questionId: string, text: string, score: number) => {
    setLocalDrafts((prev) => ({ ...prev, [questionId]: score }))
    saveAnswerMutation.mutate({ questionId, text, score })
  }

  const handleConfirmSubmit = () => {
    if (!allAnswered) {
      const firstUnansweredIdx = questions.findIndex((q) => typeof effectiveAnswers[q.id] !== 'number')
      if (firstUnansweredIdx >= 0) {
        setStep(Math.floor(firstUnansweredIdx / QUESTIONS_PER_STEP))
      }
      toast.error(`Masih ada ${questions.length - answeredCount} pertanyaan yang belum dijawab.`)
      return
    }
    submitMutation.mutate()
  }

  const isSubmitted = !!loaded?.submittedAt
  const title = assessment?.name ?? fallbackTitle ?? 'Isi Asesmen'
  const programName = assessment?.programName ?? fallbackProgramName ?? ''

  return (
    <Dialog open={open} onOpenChange={(o) => !submitMutation.isPending && onOpenChange(o)}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>{title}</DialogTitle>
            {programName ? <Badge tone="primary">{programName}</Badge> : null}
          </div>
          <DialogDescription>
            {isSubmitted
              ? 'Asesmen selesai dikirim. Berikut hasil rekomendasi peminatan untuk Anda.'
              : assessment?.instructions || 'Pilih tingkat ketertarikan Anda pada setiap pernyataan (skala 1–5).'}
          </DialogDescription>
        </DialogHeader>

        {attemptQuery.isLoading ? (
          <LoadingState label="Memuat daftar pertanyaan asesmen…" className="py-12" />
        ) : attemptQuery.isError ? (
          <ErrorState
            description={attemptQuery.error instanceof Error ? attemptQuery.error.message : 'Asesmen gagal dimuat.'}
            onRetry={() => void attemptQuery.refetch()}
          />
        ) : !loaded || !assessment ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <p className="font-heading text-sm font-semibold text-foreground">Asesmen tidak tersedia</p>
            <div className="mt-4">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : isSubmitted ? (
          <SubmittedResultView attempt={loaded} onClose={() => onOpenChange(false)} />
        ) : !questions.length ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <p className="font-heading text-sm font-semibold text-foreground">Belum ada pertanyaan tersedia</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Admin Institusi belum menambahkan soal pada Bank Soal untuk program {programName}.
            </p>
            <div className="mt-4">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : (
          /* Layout Landscape 2 Kolom */
          <div className="grid gap-5 lg:grid-cols-[1fr_270px]">
            {/* Kolom Kiri: Daftar Pertanyaan per Bagian */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Bagian {safeStep + 1} dari {totalSteps} (Soal {safeStep * QUESTIONS_PER_STEP + 1}–
                  {Math.min((safeStep + 1) * QUESTIONS_PER_STEP, questions.length)})
                </span>
                <span>Skala 1 (Sangat Tidak Tertarik) – 5 (Sangat Tertarik)</span>
              </div>

              <div className="max-h-[54vh] space-y-3 overflow-y-auto pr-1">
                {visibleQuestions.map((question, idx) => {
                  const globalNumber = safeStep * QUESTIONS_PER_STEP + idx + 1
                  const selectedScore = effectiveAnswers[question.id]
                  return (
                    <div
                      key={question.id}
                      className={cn(
                        'rounded-xl border p-4 transition-colors',
                        selectedScore ? 'border-primary/30 bg-primary-soft/20' : 'border-border bg-surface',
                      )}
                    >
                      <p className="text-sm leading-relaxed font-medium text-foreground">
                        <span className="mr-2 inline-flex size-6 items-center justify-center rounded-md bg-surface-muted font-heading text-xs font-bold text-foreground tabular-nums">
                          {globalNumber}
                        </span>
                        {question.text}
                      </p>

                      <div
                        className="mt-3 grid grid-cols-5 gap-1.5"
                        role="radiogroup"
                        aria-label={`Jawaban soal ${globalNumber}`}
                      >
                        {LIKERT_SCALE.map((option) => {
                          const active = selectedScore === option.value
                          return (
                            <button
                              key={option.value}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              disabled={submitMutation.isPending}
                              onClick={() => handleSelectOption(question.id, question.text, option.value)}
                              className={cn(
                                'flex flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition-all',
                                active
                                  ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                  : 'border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-muted/60',
                              )}
                            >
                              <span className="font-heading text-sm font-bold tabular-nums">{option.value}</span>
                              <span
                                className={cn(
                                  'mt-0.5 line-clamp-1 text-[10px]',
                                  active ? 'text-primary-foreground/90' : 'text-muted-foreground',
                                )}
                              >
                                {option.label}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeStep <= 0 || submitMutation.isPending}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                >
                  <ChevronLeft className="size-4" aria-hidden /> Sebelumnya
                </Button>
                {safeStep < totalSteps - 1 ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={submitMutation.isPending}
                    onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
                  >
                    Berikutnya <ChevronRight className="size-4" aria-hidden />
                  </Button>
                ) : (
                  <Button type="button" size="sm" loading={submitMutation.isPending} onClick={handleConfirmSubmit}>
                    <Send className="size-3.5" aria-hidden /> Kirim Jawaban
                  </Button>
                )}
              </div>
            </div>

            {/* Kolom Kanan: Progres & Navigasi Nomor Soal */}
            <aside className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface-muted/40 p-4">
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Progres Pengisian</span>
                    <span className="font-semibold text-primary tabular-nums">
                      {answeredCount}/{questions.length} ({progressPercent}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">Navigasi Nomor Soal</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {questions.map((q, index) => {
                      const answered = typeof effectiveAnswers[q.id] === 'number'
                      const inCurrentStep =
                        index >= safeStep * QUESTIONS_PER_STEP && index < (safeStep + 1) * QUESTIONS_PER_STEP
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setStep(Math.floor(index / QUESTIONS_PER_STEP))}
                          className={cn(
                            'flex h-8 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors',
                            answered
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-surface text-muted-foreground hover:border-primary/40 hover:text-foreground',
                            inCurrentStep && 'ring-2 ring-ring/50',
                          )}
                          aria-label={`Lompat ke soal ${index + 1}`}
                        >
                          {index + 1}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-1 border-t border-border pt-3 text-[11px] text-muted-foreground">
                  {LIKERT_SCALE.map((item) => (
                    <div key={item.value} className="flex items-center gap-2">
                      <span className="w-4 font-bold text-foreground tabular-nums">{item.value}</span>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <Button type="button" className="w-full" loading={submitMutation.isPending} onClick={handleConfirmSubmit}>
                  <Send className="size-4" aria-hidden />
                  {allAnswered ? 'Kirim & Lihat Hasil' : `Kirim (${answeredCount}/${questions.length})`}
                </Button>
                <p className="text-center text-[11px] text-muted-foreground">
                  {saveAnswerMutation.isPending ? 'Menyimpan draf…' : 'Draf tersimpan otomatis ke server.'}
                </p>
              </div>
            </aside>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function SubmittedResultView({ attempt, onClose }: { attempt: LoadedAttempt; onClose: () => void }) {
  const rec = attempt.recommendation
  const recommendedTrack = rec?.recommendedTrack ?? 'Belum tersedia'
  const matchPercentage = rec?.matchPercentage ?? 0
  const runnerUp = rec?.scores?.[1]
  const narrative =
    rec?.narrative ??
    buildRecommendationNarrative({
      recommendedTrack,
      confidencePercent: matchPercentage,
      runnerUpTrack: runnerUp?.track,
      runnerUpPercent: runnerUp?.percentage,
    })

  const answeredCount = Object.keys(attempt.answers ?? {}).length
  const totalQuestions = attempt.assessment.questions.length || answeredCount

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-primary/25 bg-primary-soft/50 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-xs font-semibold text-primary uppercase">
              <Sparkles className="size-4" aria-hidden /> Rekomendasi Peminatan Anda
            </p>
            <p className="font-heading text-3xl font-bold text-foreground">{recommendedTrack}</p>
          </div>
          <Badge tone="primary" className="px-3 py-1 text-sm">
            Kecocokan {matchPercentage.toFixed(1)}%
          </Badge>
        </div>

        <div className="mt-4 space-y-2 border-t border-primary/15 pt-4 text-sm leading-relaxed text-foreground">
          <p>{narrative.summary}</p>
          <p className="text-muted-foreground">{narrative.guidance}</p>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 className="size-4 text-success-foreground" aria-hidden />
          {answeredCount} dari {totalQuestions} pertanyaan telah terjawab.
        </p>
      </div>

      <DialogFooter>
        <Button type="button" onClick={onClose}>
          Selesai
        </Button>
      </DialogFooter>
    </div>
  )
}
