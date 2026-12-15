import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Plus } from 'lucide-react'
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
import { useAuth } from '@/features/auth/hooks/useAuth'
import { programService } from '@/services/academic-program.service'
import { participantService } from '@/services/participant.service'
import type { AcademicProgram } from '@/types/academic-program'
import type { Participant } from '@/types/participant'
import { ParticipantDetailDialog } from '../components/ParticipantDetailDialog'
import { ParticipantFormDialog, type ParticipantFormValues } from '../components/ParticipantFormDialog'

const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_PROGRAMS: AcademicProgram[] = []
const EMPTY_PARTICIPANTS: Participant[] = []

export function ParticipantsPage() {
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const [search, setSearch] = useState('')
  const [programFilter, setProgramFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [editor, setEditor] = useState<Participant | null | undefined>()
  const [detailParticipant, setDetailParticipant] = useState<Participant | null>(null)
  const [changing, setChanging] = useState<Participant | null>(null)

  const client = useQueryClient()
  const key = ['participants', institutionId]
  const available = participantService.available && !!institutionId

  const query = useQuery({
    queryKey: key,
    queryFn: () => participantService.list(institutionId),
    enabled: available,
    retry: false,
  })
  const programsQuery = useQuery({
    queryKey: ['academic-programs', institutionId],
    queryFn: () => programService.list(institutionId),
    enabled: available && programService.available,
    retry: false,
  })

  const programs = programsQuery.data ?? EMPTY_PROGRAMS
  const participants = query.data ?? EMPTY_PARTICIPANTS

  const refresh = () => client.invalidateQueries({ queryKey: key })
  const toggle = useMutation({
    mutationFn: (row: Participant) => participantService.setActive(institutionId, row.id, !row.active),
    onSuccess: async () => {
      setChanging(null)
      toast.success('Status peserta diperbarui.')
      await refresh()
    },
    onError: (error) => toast.error(error.message || 'Gagal mengubah status peserta.'),
  })

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return participants.filter((peserta) => {
      const assignedProgramId = peserta.academicProgramId ?? ''
      if (programFilter === 'unassigned' && assignedProgramId) return false
      if (programFilter !== 'all' && programFilter !== 'unassigned' && assignedProgramId !== programFilter) {
        return false
      }
      if (!term) return true
      return `${peserta.name} ${peserta.email} ${peserta.academicProgramName ?? ''}`.toLowerCase().includes(term)
    })
  }, [participants, programFilter, search])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize],
  )

  const handleSaveParticipant = async (values: ParticipantFormValues) => {
    await participantService.save(
      institutionId,
      user?.institutionName ?? '',
      {
        name: values.name,
        email: values.email,
        academicProgramId: values.programId || null,
      },
      editor?.id,
    )
    setEditor(undefined)
    toast.success('Peserta tersimpan.')
    await refresh()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Manajemen Peserta"
        description={user?.institutionName}
        actions={
          available ? (
            <Button onClick={() => setEditor(null)}>
              <Plus aria-hidden /> Tambah peserta
            </Button>
          ) : undefined
        }
      />

      <Card className="overflow-hidden">
        {!available ? (
          <EmptyState
            title="Data peserta belum tersedia"
            description={
              participantService.available
                ? 'Akun belum terhubung ke institusi.'
                : 'Modul menunggu integrasi API peserta.'
            }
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
                  placeholder="Cari nama atau email peserta…"
                />

                <select
                  aria-label="Filter program akademik"
                  value={programFilter}
                  onChange={(e) => {
                    setProgramFilter(e.target.value)
                    setPage(1)
                  }}
                  className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:outline-none"
                >
                  <option value="all">Semua Program</option>
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.name}
                    </option>
                  ))}
                  <option value="unassigned">Belum diatur</option>
                </select>
              </FilterBar>
            </div>

            {query.isLoading ? (
              <LoadingState label="Memuat daftar peserta…" />
            ) : query.isError ? (
              <ErrorState description="Daftar peserta gagal dibaca." onRetry={() => void query.refetch()} />
            ) : !filteredRows.length ? (
              <EmptyState
                title={search.trim() || programFilter !== 'all' ? 'Peserta tidak ditemukan' : 'Belum ada peserta'}
                description={
                  search.trim() || programFilter !== 'all'
                    ? 'Coba ubah kata kunci pencarian atau filter program.'
                    : 'Tambahkan peserta pertama untuk institusi Anda.'
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Peserta</TableHead>
                      <TableHead>Email Login</TableHead>
                      <TableHead>Program Akademik</TableHead>
                      <TableHead>Rekomendasi</TableHead>
                      <TableHead className="w-28">Status</TableHead>
                      <TableHead className="w-56 text-right">Tindakan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedRows.map((peserta) => {
                      const latestRec = peserta.latestRecommendation
                      return (
                        <TableRow key={peserta.id}>
                          <TableCell className="font-medium text-foreground">{peserta.name}</TableCell>
                          <TableCell className="text-muted-foreground">{peserta.email}</TableCell>
                          <TableCell>
                            {peserta.academicProgramName ? (
                              <Badge tone="primary">{peserta.academicProgramName}</Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">Belum diatur</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {latestRec?.recommendedTrack ? (
                              <Badge tone="info">
                                {latestRec.recommendedTrack} ({latestRec.confidencePercent.toFixed(0)}%)
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">Belum asesmen</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={peserta.active ? 'active' : 'inactive'} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button
                                size="icon"
                                variant="outline"
                                className="size-8"
                                onClick={() => setDetailParticipant(peserta)}
                                aria-label={`Lihat detail dan hasil rekomendasi ${peserta.name}`}
                                title="Detail & Hasil Rekomendasi"
                              >
                                <Eye className="size-4" aria-hidden />
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditor(peserta)}>
                                Ubah
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setChanging(peserta)}>
                                {peserta.active ? 'Nonaktifkan' : 'Aktifkan'}
                              </Button>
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
          </>
        )}
      </Card>

      {editor !== undefined ? (
        <ParticipantFormDialog
          peserta={editor}
          programs={programs}
          initialProgramId={editor?.academicProgramId ?? ''}
          onClose={() => setEditor(undefined)}
          onSave={handleSaveParticipant}
        />
      ) : null}

      {detailParticipant ? (
        <ParticipantDetailDialog
          open={!!detailParticipant}
          onOpenChange={(open) => {
            if (!open) setDetailParticipant(null)
          }}
          institutionId={institutionId}
          participant={detailParticipant}
        />
      ) : null}

      <ConfirmDialog
        open={!!changing}
        onOpenChange={(open) => {
          if (!open) setChanging(null)
        }}
        title={changing?.active ? 'Nonaktifkan akun peserta?' : 'Aktifkan akun peserta?'}
        description={changing?.email}
        variant={changing?.active ? 'destructive' : 'default'}
        confirmLabel={changing?.active ? 'Nonaktifkan' : 'Aktifkan'}
        loading={toggle.isPending}
        onConfirm={() => {
          if (changing) toggle.mutate(changing)
        }}
      />
    </div>
  )
}
