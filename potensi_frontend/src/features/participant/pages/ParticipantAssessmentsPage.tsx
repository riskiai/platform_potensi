import { useMemo, useState } from 'react'
import { ClipboardList, Eye, Play } from 'lucide-react'
import { FilterBar, SearchInput } from '@/components/shared/FilterBar'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { PublishedAssessmentSummary } from '@/services/academic-program.service'
import { ParticipantAssessmentModal } from '../components/ParticipantAssessmentModal'
import { ParticipantResultModal } from '../components/ParticipantResultModal'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

const PAGE_SIZE_OPTIONS = [5, 10, 20]

export function ParticipantAssessmentsPage() {
  const {
    query,
    available,
    institutionId,
    participantId,
    unavailable,
    assessments,
    refreshAll,
  } = useParticipantAssessments()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [takingAssessment, setTakingAssessment] = useState<PublishedAssessmentSummary | null>(null)
  const [viewingResultId, setViewingResultId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return assessments.filter((item) => {
      const done = item.attemptStatus === 'completed'
      if (statusFilter === 'pending' && done) return false
      if (statusFilter === 'completed' && !done) return false
      if (!term) return true
      return `${item.name} ${item.programName}`.toLowerCase().includes(term)
    })
  }, [assessments, statusFilter, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assessment Saya"
        description="Daftar asesmen peminatan yang ditugaskan kepada Anda."
      />

      <Card className="overflow-hidden">
        {!available ? (
          <EmptyState title="Data asesmen belum tersedia" description={unavailable} />
        ) : (
          <>
            <div className="border-b border-border p-4 sm:px-5">
              <FilterBar>
                <SearchInput
                  value={search}
                  onChange={(val) => {
                    setSearch(val)
                    setPage(1)
                  }}
                  placeholder="Cari nama asesmen…"
                />

                <select
                  aria-label="Filter status asesmen"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as 'all' | 'pending' | 'completed')
                    setPage(1)
                  }}
                  className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="pending">Belum Dikerjakan</option>
                  <option value="completed">Selesai</option>
                </select>
              </FilterBar>
            </div>

            {query.isPending ? (
              <LoadingState label="Memuat daftar asesmen…" />
            ) : query.isError ? (
              <ErrorState description="Daftar asesmen gagal dimuat." onRetry={() => void query.refetch()} />
            ) : !filtered.length ? (
              <EmptyState
                icon={ClipboardList}
                title={search.trim() || statusFilter !== 'all' ? 'Asesmen tidak ditemukan' : 'Belum ada asesmen'}
                description={
                  search.trim() || statusFilter !== 'all'
                    ? 'Coba ubah pencarian atau filter status.'
                    : 'Asesmen akan muncul setelah dipublikasikan oleh admin institusi.'
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Asesmen</TableHead>
                      <TableHead className="w-40">Program</TableHead>
                      <TableHead className="w-28">Soal</TableHead>
                      <TableHead className="w-40">Status</TableHead>
                      <TableHead className="w-44 text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.map((assessment) => {
                      const done = assessment.attemptStatus === 'completed'
                      const draftCount = assessment.answeredCount ?? 0
                      return (
                        <TableRow key={assessment.id}>
                          <TableCell>
                            <p className="font-medium text-foreground">{assessment.name}</p>
                            {assessment.instructions ? (
                              <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">
                                {assessment.instructions}
                              </p>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <Badge tone="primary">{assessment.programName}</Badge>
                          </TableCell>
                          <TableCell className="tabular-nums">{assessment.questionCount} soal</TableCell>
                          <TableCell>
                            {done ? (
                              <StatusBadge status="completed" label="Selesai" />
                            ) : draftCount > 0 ? (
                              <StatusBadge
                                status="in_progress"
                                label={`Draf (${draftCount}/${assessment.questionCount})`}
                              />
                            ) : (
                              <StatusBadge status="pending" label="Belum dikerjakan" />
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {done ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setViewingResultId(assessment.id)}
                              >
                                <Eye className="size-3.5" aria-hidden /> Lihat Hasil
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                disabled={assessment.questionCount === 0}
                                onClick={() => setTakingAssessment(assessment)}
                              >
                                <Play className="size-3.5" aria-hidden />
                                {draftCount > 0 ? 'Lanjutkan' : 'Kerjakan'}
                              </Button>
                            )}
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
                    total={filtered.length}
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
          </>
        )}
      </Card>

      {takingAssessment ? (
        <ParticipantAssessmentModal
          key={takingAssessment.id}
          open={!!takingAssessment}
          onOpenChange={(open) => {
            if (!open) setTakingAssessment(null)
          }}
          institutionId={institutionId}
          participantId={participantId}
          assessmentId={takingAssessment.id}
          fallbackTitle={takingAssessment.name}
          fallbackProgramName={takingAssessment.programName}
          onSubmitted={refreshAll}
        />
      ) : null}

      <ParticipantResultModal
        open={!!viewingResultId}
        onOpenChange={(open) => {
          if (!open) setViewingResultId(null)
        }}
        institutionId={institutionId}
        participantId={participantId}
        assessmentId={viewingResultId}
      />
    </div>
  )
}
