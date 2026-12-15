import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, History } from 'lucide-react'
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
import { formatDateTime } from '@/lib/format'
import { ParticipantResultModal } from '../components/ParticipantResultModal'
import { useParticipantAssessments } from '../hooks/useParticipantAssessments'

const PAGE_SIZE_OPTIONS = [5, 10, 20]

export function ParticipantAssessmentHistoryPage() {
  const { available, institutionId, participantId, historyQuery, history } = useParticipantAssessments()

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [viewingResultId, setViewingResultId] = useState<string | null>(null)

  const rows = useMemo(
    () =>
      [...history]
        .map((item) => ({
          assessmentId: item.assessmentId,
          assessmentName: item.assessmentName,
          submittedAt: item.submittedAt,
          answerCount: item.answerCount,
          recommendedTrack: item.recommendation?.recommendedTrack ?? null,
          matchPercentage:
            typeof item.recommendation?.matchPercentage === 'number'
              ? item.recommendation.matchPercentage
              : null,
        }))
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [history],
  )

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((row) =>
      `${row.assessmentName} ${row.recommendedTrack ?? ''}`.toLowerCase().includes(term),
    )
  }, [rows, search])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Riwayat Assessment"
        description="Daftar asesmen yang telah Anda kirim beserta hasil rekomendasinya."
      />

      <Card className="overflow-hidden">
        {!available ? (
          <EmptyState
            title="Riwayat belum tersedia"
            description="Hubungi admin untuk menghubungkan akunmu dengan institusi."
          />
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
                  placeholder="Cari nama asesmen atau rekomendasi…"
                />
              </FilterBar>
            </div>

            {historyQuery.isPending && rows.length === 0 ? (
              <LoadingState label="Memuat riwayat pengiriman…" />
            ) : historyQuery.isError && rows.length === 0 ? (
              <ErrorState
                description="Riwayat pengiriman gagal dimuat."
                onRetry={() => void historyQuery.refetch()}
              />
            ) : !filteredRows.length ? (
              <EmptyState
                icon={History}
                title={search.trim() ? 'Riwayat tidak ditemukan' : 'Belum ada pengiriman'}
                description={
                  search.trim()
                    ? 'Coba kata kunci lain.'
                    : 'Riwayat akan terisi otomatis setelah kamu menyelesaikan asesmen.'
                }
                action={
                  !search.trim() ? (
                    <Button asChild variant="outline">
                      <Link to={ROUTES.participant.assessments}>Lihat Assessment Saya</Link>
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Asesmen</TableHead>
                      <TableHead className="w-44">Waktu Kirim</TableHead>
                      <TableHead className="w-24">Jawaban</TableHead>
                      <TableHead>Hasil Rekomendasi</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      <TableHead className="w-36 text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedRows.map((row) => (
                      <TableRow key={row.assessmentId}>
                        <TableCell className="font-medium text-foreground">{row.assessmentName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <time dateTime={row.submittedAt}>{formatDateTime(row.submittedAt)}</time>
                        </TableCell>
                        <TableCell className="tabular-nums">{row.answerCount} soal</TableCell>
                        <TableCell>
                          {row.recommendedTrack ? (
                            <Badge tone="primary">
                              {row.recommendedTrack}
                              {row.matchPercentage !== null ? ` (${row.matchPercentage.toFixed(1)}%)` : ''}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status="completed" label="Terkirim" />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setViewingResultId(row.assessmentId)}
                          >
                            <Eye className="size-3.5" aria-hidden /> Lihat Hasil
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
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
          </>
        )}
      </Card>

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
