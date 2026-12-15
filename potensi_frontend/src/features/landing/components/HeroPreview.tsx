import { CheckCircle2, Clock, Sparkles } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'

const PREVIEW_SCALE = [1, 2, 3, 4, 5] as const

/**
 * Ilustrasi ringkas alur produk (kuesioner skala 1–5 → rekomendasi Cosine Similarity).
 */
export function HeroPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md select-none lg:max-w-none">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/10 via-accent/10 to-transparent blur-2xl" />

      {/* Kartu kuesioner skala 1-5 */}
      <div className="rounded-2xl border border-border/70 bg-surface p-5 shadow-elevated">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Logo variant="mark" className="h-7" />
            <span className="font-heading text-sm font-semibold text-foreground">Assessment Peminatan</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent-strong">
            <Clock className="size-3" /> Berlangsung
          </span>
        </div>

        <div className="mb-3.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full w-3/5 rounded-full bg-primary" />
        </div>

        <p className="mb-3 text-sm leading-snug font-medium text-foreground">
          Seberapa tertarik Anda mengolah data menjadi wawasan?
        </p>

        <div className="grid grid-cols-5 gap-2">
          {PREVIEW_SCALE.map((value) => {
            const active = value === 5
            return (
              <div
                key={value}
                className={
                  active
                    ? 'flex h-10 items-center justify-center rounded-lg border border-primary bg-primary font-heading text-sm font-bold text-primary-foreground shadow-xs tabular-nums'
                    : 'flex h-10 items-center justify-center rounded-lg border border-border bg-background/60 font-heading text-sm font-semibold text-muted-foreground tabular-nums'
                }
              >
                {value}
              </div>
            )
          })}
        </div>

        <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
          <span>Sangat Tidak Tertarik</span>
          <span>Sangat Tertarik</span>
        </div>
      </div>

      {/* Kartu rekomendasi tersusun rapi tanpa menutupi tombol skala */}
      <div className="relative z-10 mt-3 ml-auto w-64 rounded-2xl border border-border/70 bg-surface p-3.5 shadow-elevated sm:mr-2">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning text-warning-foreground">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Rekomendasi Utama</p>
            <p className="truncate font-heading text-sm font-bold text-foreground">Data Science</p>
          </div>
          <span className="ml-auto rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
            Otomatis
          </span>
        </div>
        <p className="mt-2 flex items-center gap-1 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
          <CheckCircle2 className="size-3 text-success-foreground" /> Dihitung dengan Cosine Similarity
        </p>
      </div>
    </div>
  )
}
