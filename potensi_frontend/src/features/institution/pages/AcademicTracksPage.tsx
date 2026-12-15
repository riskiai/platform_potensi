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
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { programService, trackService } from '@/services/academic-program.service'
import type { AcademicProgram } from '@/types/academic-program'
import type { AcademicTrack } from '@/types/academic-track'
import { TrackFormDialog } from '../components/TrackFormDialog'

const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_PROGRAMS: AcademicProgram[] = []
const EMPTY_TRACKS: AcademicTrack[] = []

export function AcademicTracksPage() {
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
  const [editor, setEditor] = useState<AcademicTrack | null | undefined>()
  const [deleting, setDeleting] = useState<AcademicTrack | null>(null)

  const client = useQueryClient()
  const tracksKey = ['academic-tracks', institutionId, activeProgram?.id ?? '']
  const tracksQuery = useQuery({
    queryKey: tracksKey,
    queryFn: () => trackService.list(institutionId, activeProgram!.id),
    enabled: available && !!activeProgram?.id,
    retry: false,
  })
  const refresh = () => client.invalidateQueries({ queryKey: tracksKey })

  const remove = useMutation({
    mutationFn: (id: string) => trackService.remove(institutionId, activeProgram!.id, id),
    onSuccess: async () => {
      setDeleting(null)
      toast.success('Track dihapus.')
      await refresh()
    },
    onError: (error) => toast.error(error.message || 'Gagal menghapus track.'),
  })

  const tracks = tracksQuery.data ?? EMPTY_TRACKS
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return tracks
    return tracks.filter((track) => `${track.name} ${track.description ?? ''}`.toLowerCase().includes(term))
  }, [tracks, search])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Track Akademik"
        description={user?.institutionName}
        actions={
          activeProgram ? (
            <Button onClick={() => setEditor(null)}>
              <Plus aria-hidden /> Tambah track
            </Button>
          ) : undefined
        }
      />

      {!available ? (
        <Card>
          <EmptyState title="Data track belum tersedia" description="Akun belum terhubung ke institusi." />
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
            description="Tambahkan program akademik terlebih dahulu sebelum membuat track peminatan."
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
                placeholder="Cari nama track…"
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

          {tracksQuery.isLoading ? (
            <LoadingState label="Memuat track akademik…" />
          ) : tracksQuery.isError ? (
            <ErrorState description="Daftar track gagal dibaca." onRetry={() => void tracksQuery.refetch()} />
          ) : !filteredRows.length ? (
            <EmptyState
              title={search.trim() ? 'Track tidak ditemukan' : 'Belum ada track akademik'}
              description={
                search.trim()
                  ? 'Coba kata kunci lain.'
                  : `Tambahkan track pertama untuk program ${activeProgram.name}.`
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Track</TableHead>
                    <TableHead>Deskripsi</TableHead>
                    <TableHead className="w-36 text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedRows.map((track) => (
                    <TableRow key={track.id}>
                      <TableCell className="font-medium text-foreground">{track.name}</TableCell>
                      <TableCell className="max-w-xl whitespace-normal text-muted-foreground">
                        {track.description || '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => setEditor(track)}>
                            Ubah
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleting(track)}
                          >
                            Hapus
                          </Button>
                        </div>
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
        </Card>
      )}

      {editor !== undefined && activeProgram ? (
        <TrackFormDialog
          track={editor}
          onClose={() => setEditor(undefined)}
          onSave={async (values) => {
            await trackService.save(institutionId, activeProgram.id, values, editor?.id)
            setEditor(undefined)
            toast.success('Track tersimpan.')
            await refresh()
          }}
        />
      ) : null}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title="Hapus track akademik?"
        description={deleting?.name}
        variant="destructive"
        confirmLabel="Hapus track"
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id)
        }}
      />
    </div>
  )
}
