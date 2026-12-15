import { useMemo, useState } from 'react'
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
import { useAuth } from '@/features/auth/hooks/useAuth'
import { programService } from '@/services/academic-program.service'
import type { AcademicProgram } from '@/types/academic-program'
import { ProgramFormDialog } from '../components/ProgramFormDialog'

const PAGE_SIZE_OPTIONS = [5, 10, 20]
const EMPTY_PROGRAMS: AcademicProgram[] = []

export function AcademicProgramsPage() {
  const { user } = useAuth()
  const institutionId = user?.institutionId ?? ''
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [editor, setEditor] = useState<AcademicProgram | null | undefined>()
  const [deleting, setDeleting] = useState<AcademicProgram | null>(null)

  const client = useQueryClient()
  const key = ['academic-programs', institutionId]
  const available = programService.available && !!institutionId

  const query = useQuery({
    queryKey: key,
    queryFn: () => programService.list(institutionId),
    enabled: available,
    retry: false,
  })
  const refresh = () => client.invalidateQueries({ queryKey: key })

  const remove = useMutation({
    mutationFn: (id: string) => programService.remove(institutionId, id),
    onSuccess: async () => {
      setDeleting(null)
      toast.success('Program dihapus.')
      await refresh()
    },
    onError: (error) => toast.error(error.message || 'Gagal menghapus program.'),
  })

  const programs = query.data ?? EMPTY_PROGRAMS
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return programs
    return programs.filter((program) =>
      `${program.name} ${program.description ?? ''}`.toLowerCase().includes(term),
    )
  }, [programs, search])

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Program Akademik"
        description={user?.institutionName}
        actions={
          available ? (
            <Button onClick={() => setEditor(null)}>
              <Plus aria-hidden /> Tambah program
            </Button>
          ) : undefined
        }
      />

      <Card className="overflow-hidden">
        {!available ? (
          <EmptyState
            title="Data program belum tersedia"
            description={
              programService.available
                ? 'Akun belum terhubung ke institusi.'
                : 'Modul menunggu integrasi API program akademik.'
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
                  placeholder="Cari nama program…"
                />
              </FilterBar>
            </div>

            {query.isLoading ? (
              <LoadingState label="Memuat program akademik…" />
            ) : query.isError ? (
              <ErrorState description="Daftar program gagal dibaca." onRetry={() => void query.refetch()} />
            ) : !filteredRows.length ? (
              <EmptyState
                title={search.trim() ? 'Program tidak ditemukan' : 'Belum ada program akademik'}
                description={
                  search.trim()
                    ? 'Coba kata kunci lain.'
                    : 'Tambahkan program pertama untuk institusi Anda.'
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Program</TableHead>
                      <TableHead>Deskripsi</TableHead>
                      <TableHead className="w-36 text-right">Tindakan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagedRows.map((program) => (
                      <TableRow key={program.id}>
                        <TableCell className="font-medium text-foreground">{program.name}</TableCell>
                        <TableCell className="max-w-xl whitespace-normal text-muted-foreground">
                          {program.description || '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => setEditor(program)}>
                              Ubah
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setDeleting(program)}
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
          </>
        )}
      </Card>

      {editor !== undefined ? (
        <ProgramFormDialog
          program={editor}
          onClose={() => setEditor(undefined)}
          onSave={async (values) => {
            await programService.save(institutionId, values, editor?.id)
            setEditor(undefined)
            toast.success('Program tersimpan.')
            await refresh()
          }}
        />
      ) : null}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        title="Hapus program akademik?"
        description={deleting?.name}
        variant="destructive"
        confirmLabel="Hapus program"
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id)
        }}
      />
    </div>
  )
}
