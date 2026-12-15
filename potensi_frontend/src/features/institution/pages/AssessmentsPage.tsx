import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/dialogs'
import { FilterBar, SearchInput } from '@/components/shared/FilterBar'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { assessmentService, programService } from '@/services/academic-program.service'
import {
  institutionQuestionService,
  type InstitutionQuestion,
} from '@/services/institution-question.service'
import { participantService } from '@/services/participant.service'
import type { AcademicProgram } from '@/types/academic-program'
import type { AssessmentDefinition, AssessmentInput } from '@/types/assessment-definition'
import type { Participant } from '@/types/participant'
import { AssessmentFormDialog } from '../components/AssessmentFormDialog'

const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_PROGRAMS: AcademicProgram[] = []
const EMPTY_ASSESSMENTS: AssessmentDefinition[] = []
const EMPTY_QUESTIONS: InstitutionQuestion[] = []
const EMPTY_PARTICIPANTS: Participant[] = []

export function AssessmentsPage() {
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const available = programService.available && !!institutionId

  const programsQuery = useQuery({
    queryKey: ['academic-programs', institutionId],
    queryFn: () => programService.list(institutionId),
    enabled: available,
    retry: false,
  })
  const programs = programsQuery.data ?? EMPTY_PROGRAMS

  const [selectedProgramId, setSelectedProgramId] = useState('')
  const activeProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) ?? programs[0] ?? null,
    [programs, selectedProgramId],
  )

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editor, setEditor] = useState<AssessmentDefinition | null | undefined>()
  const [decision, setDecision] = useState<{ row: AssessmentDefinition; action: 'delete' | 'draft' | 'published' } | null>(null)

  const client = useQueryClient()
  const assessmentsKey = ['assessment-definitions', institutionId, activeProgram?.id ?? '']
  const assessmentsQuery = useQuery({
    queryKey: assessmentsKey,
    queryFn: () => assessmentService.list(institutionId, activeProgram!.id),
    enabled: available && !!activeProgram?.id,
    retry: false,
  })
  const questionsQuery = useQuery({
    queryKey: ['institution-question-bank', institutionId, activeProgram?.id ?? ''],
    queryFn: () => institutionQuestionService.list(institutionId, activeProgram!.id),
    enabled: available && !!activeProgram?.id,
    retry: false,
  })
  const participantsQuery = useQuery({
    queryKey: ['participants', institutionId],
    queryFn: () => participantService.list(institutionId),
    enabled: available && participantService.available,
    retry: false,
  })

  const programQuestions = questionsQuery.data ?? EMPTY_QUESTIONS
  const programParticipants = useMemo(() => {
    if (!activeProgram) return EMPTY_PARTICIPANTS
    const all = participantsQuery.data ?? EMPTY_PARTICIPANTS
    return all.filter((p) => p.active && p.academicProgramId === activeProgram.id)
  }, [participantsQuery.data, activeProgram])

  const assessments = assessmentsQuery.data ?? EMPTY_ASSESSMENTS
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return assessments
    return assessments.filter((asesmen) => asesmen.name.toLowerCase().includes(term))
  }, [assessments, search])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize],
  )

  const refresh = () => client.invalidateQueries({ queryKey: assessmentsKey })
  const change = useMutation({
    mutationFn: async ({ row, action }: NonNullable<typeof decision>) => {
      if (!activeProgram) return
      if (action === 'delete') {
        await assessmentService.remove(institutionId, activeProgram.id, row.id)
      } else {
        await assessmentService.setStatus(institutionId, activeProgram.id, row.id, action)
      }
    },
    onSuccess: async () => {
      setDecision(null)
      toast.success('Perubahan asesmen tersimpan.')
      await refresh()
    },
    onError: (error) => toast.error(error.message || 'Perubahan gagal disimpan.'),
  })

  const handleSaveAssessment = async (values: AssessmentInput) => {
    if (!activeProgram) return
    await assessmentService.save(institutionId, activeProgram.id, values, editor?.id)
    setEditor(undefined)
    toast.success('Asesmen tersimpan.')
    await refresh()
  }

  const confirmLabel =
    decision?.action === 'delete'
      ? 'Hapus asesmen'
      : decision?.action === 'draft'
        ? 'Kembalikan ke draf'
        : 'Publikasikan'

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Assessment"
        description={
          user?.institutionName
            ? `${user.institutionName} · Atur paket soal, peserta, dan publikasi asesmen per program.`
            : 'Atur paket soal, peserta, dan publikasi asesmen per program.'
        }
        actions={
          activeProgram ? (
            <Button onClick={() => setEditor(null)}>
              <Plus aria-hidden /> Tambah asesmen
            </Button>
          ) : undefined
        }
      />

      {!available ? (
        <Card>
          <EmptyState title="Data asesmen belum tersedia" description="Akun belum terhubung ke institusi." />
        </Card>
      ) : programsQuery.isLoading ? (
        <Card>
          <LoadingState label="Memuat program akademik…" />
        </Card>
      ) : programsQuery.isError ? (
        <Card>
          <ErrorState description="Daftar program gagal dimuat." onRetry={() => void programsQuery.refetch()} />
        </Card>
      ) : !activeProgram ? (
        <Card>
          <EmptyState
            title="Belum ada program akademik"
            description="Tambahkan program akademik terlebih dahulu sebelum membuat asesmen."
            action={
              <Button asChild>
                <Link to={ROUTES.admin.programs}>Kelola Program Akademik</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-border p-4 sm:px-5">
            <FilterBar>
              <SearchInput
                key={activeProgram.id}
                value={search}
                onChange={(val) => {
                  setSearch(val)
                  setPage(1)
                }}
                placeholder="Cari nama asesmen…"
              />

              <select
                aria-label="Pilih program akademik"
                value={activeProgram.id}
                onChange={(e) => {
                  setSelectedProgramId(e.target.value)
                  setSearch('')
                  setPage(1)
                }}
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
              >
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name}
                  </option>
                ))}
              </select>
            </FilterBar>
          </div>

          {assessmentsQuery.isLoading ? (
            <LoadingState label="Memuat daftar asesmen…" />
          ) : assessmentsQuery.isError ? (
            <ErrorState description="Daftar asesmen gagal dibaca." onRetry={() => void assessmentsQuery.refetch()} />
          ) : !filteredRows.length ? (
            <EmptyState
              title={search.trim() ? 'Asesmen tidak ditemukan' : 'Belum ada asesmen'}
              description={
                search.trim()
                  ? 'Coba kata kunci lain.'
                  : `Tambahkan asesmen pertama untuk program ${activeProgram.name}.`
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Asesmen</TableHead>
                    <TableHead className="w-40">Bank Soal</TableHead>
                    <TableHead className="w-40">Peserta</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                    <TableHead className="w-60 text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedRows.map((row) => {
                    const qMode = row.questionSelectionMode ?? 'default'
                    const pMode = row.participantSelectionMode ?? 'default'
                    const questionCount = row.assignedQuestionCount ?? programQuestions.length
                    const participantCount = row.assignedParticipantCount ?? programParticipants.length

                    return (
                      <TableRow key={row.id}>
                        <TableCell>
                          <p className="font-medium text-foreground">{row.name}</p>
                          {row.instructions ? (
                            <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">{row.instructions}</p>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <Badge tone={questionCount > 0 ? 'primary' : 'warning'}>
                            {qMode === 'default' ? 'Default' : 'Pilihan'} ({questionCount})
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge tone={participantCount > 0 ? 'info' : 'warning'}>
                            {pMode === 'default' ? 'Default' : 'Pilihan'} ({participantCount})
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={row.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {row.status === 'draft' ? (
                              <>
                                <Button size="sm" variant="outline" onClick={() => setEditor(row)}>
                                  Ubah
                                </Button>
                                <Button size="sm" onClick={() => setDecision({ row, action: 'published' })}>
                                  Publikasikan
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => setDecision({ row, action: 'delete' })}
                                >
                                  Hapus
                                </Button>
                              </>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setDecision({ row, action: 'draft' })}
                              >
                                Kembalikan ke draf
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              <div className="border-t border-border px-4 py-3 sm:px-5">
                <Pagination
                  page={safePage}
                  pageSize={pageSize}
                  total={filteredRows.length}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size)
                    setPage(1)
                  }}
                />
              </div>
            </>
          )}
        </Card>
      )}

      {editor !== undefined && activeProgram ? (
        <AssessmentFormDialog
          asesmen={editor}
          programName={activeProgram.name}
          programQuestions={programQuestions}
          programParticipants={programParticipants}
          onClose={() => setEditor(undefined)}
          onSave={handleSaveAssessment}
        />
      ) : null}

      <ConfirmDialog
        open={!!decision}
        onOpenChange={(open) => {
          if (!open) setDecision(null)
        }}
        title={`${confirmLabel}?`}
        description={decision?.row.name}
        variant={decision?.action === 'delete' ? 'destructive' : 'default'}
        confirmLabel={confirmLabel}
        loading={change.isPending}
        onConfirm={() => {
          if (decision) change.mutate(decision)
        }}
      />
    </div>
  )
}
