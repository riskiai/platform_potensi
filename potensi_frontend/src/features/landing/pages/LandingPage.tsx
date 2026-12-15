import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Building2,
  Check,
  ClipboardCheck,
  GraduationCap,
  Network,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { HeroPreview } from '../components/HeroPreview'
import { Reveal } from '../components/Reveal'

const STEPS: { icon: LucideIcon; title: string; desc: string }[] = [
  {
    icon: Building2,
    title: 'Daftar Institusi',
    desc: 'Institusi mengajukan kemitraan dan menerima akses admin lewat email.',
  },
  {
    icon: ClipboardCheck,
    title: 'Siapkan Assessment',
    desc: 'Admin mengatur program, track, bank soal, dan daftar peserta.',
  },
  {
    icon: UserRound,
    title: 'Isi Kuesioner',
    desc: 'Peserta menjawab kuesioner minat skala 1–5 secara online.',
  },
  {
    icon: Sparkles,
    title: 'Terima Rekomendasi',
    desc: 'Sistem menghitung kecocokan setiap track secara otomatis.',
  },
]

const ROLES: { icon: LucideIcon; title: string; desc: string; points: string[] }[] = [
  {
    icon: ShieldCheck,
    title: 'Platform Owner',
    desc: 'Pengelola ekosistem & master sistem.',
    points: [
      'Persetujuan pendaftaran institusi',
      'Template bank soal standar',
      'Manajemen model Cosine Similarity',
    ],
  },
  {
    icon: Building2,
    title: 'Admin Institusi',
    desc: 'Pengelola assessment di tiap kampus.',
    points: [
      'Program, track & bank soal fleksibel',
      'Kelola peserta & publikasi assessment',
      'Pantau detail hasil rekomendasi',
    ],
  },
  {
    icon: Users,
    title: 'Peserta',
    desc: 'Mahasiswa yang mengikuti assessment.',
    points: [
      'Kerjakan assessment sesuai prodi',
      'Kuesioner skala 1–5 dengan auto-save',
      'Lihat rekomendasi & riwayat',
    ],
  },
]

const OTHER_PROGRAMS = ['Sistem Informasi', 'Manajemen', 'Akuntansi', 'Ilmu Komunikasi', 'Prodi Lainnya']

export function LandingPage() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-48 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-primary/[0.07] blur-3xl" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-16 lg:pb-24">
          <Reveal>
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-card">
              <span className="size-1.5 rounded-full bg-brand-gold" aria-hidden />
              Platform Rekomendasi Peminatan Akademik
            </span>
            <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight text-foreground sm:text-5xl">
              Bantu mahasiswa menemukan <span className="text-primary">peminatan</span> yang tepat.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Kelola assessment minat secara fleksibel dan hasilkan rekomendasi peminatan otomatis berbasis data.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to={ROUTES.registerInstitution}>
                  Daftarkan Institusi <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={ROUTES.login}>Masuk ke Akun</Link>
              </Button>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {['Multi-jurusan & track', 'Otomatis dengan Cosine Similarity', 'Tiga peran terintegrasi'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="size-4 text-primary" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            <HeroPreview />
          </Reveal>
        </div>
      </section>

      {/* CARA KERJA */}
      <Section id="cara-kerja" eyebrow="Cara Kerja" title="Empat langkah sederhana" className="bg-surface">
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.05}>
              <li className="relative flex h-full flex-col gap-2.5 rounded-2xl border border-border/70 bg-background/60 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
                    <s.icon className="size-5" aria-hidden />
                  </div>
                  <span className="font-heading text-2xl font-extrabold text-border">0{i + 1}</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-foreground">{s.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Section>

      {/* FITUR PER ROLE */}
      <Section id="fitur" eyebrow="Fitur" title="Dirancang untuk setiap peran">
        <div className="grid gap-5 lg:grid-cols-3">
          {ROLES.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.05}>
              <Card className="flex h-full flex-col gap-4 p-6">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <r.icon className="size-5" aria-hidden />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{r.title}</h3>
                    <p className="text-xs text-muted-foreground">{r.desc}</p>
                  </div>
                </div>
                <ul className="flex flex-col gap-2 border-t border-border/70 pt-3">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-sm text-foreground">
                      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </Card>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* PROGRAM & TRACK AKADEMIK (FLEKSIBEL + STUDI KASUS UNSIA) */}
      <Section
        id="track"
        eyebrow="Program & Track"
        title="Fleksibel untuk berbagai jurusan"
        description="Institusi bebas mengatur program studi dan track sendiri. Implementasi awal diuji coba pada Prodi Informatika Universitas Siber Asia."
        className="bg-surface"
      >
        <div className="space-y-5">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft/60 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <GraduationCap className="size-4" aria-hidden />
              Uji Coba Awal: Universitas Siber Asia · Informatika
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <TrackCard
              icon={BrainCircuit}
              title="Data Science"
              desc="Analisis data, statistik, machine learning, dan pengambilan keputusan berbasis data."
              tone="primary"
            />
            <TrackCard
              icon={Network}
              title="Networking"
              desc="Infrastruktur jaringan, administrasi server, keamanan siber, dan teknologi cloud."
              tone="accent"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-muted-foreground">
            <span>Dapat disesuaikan untuk:</span>
            {OTHER_PROGRAMS.map((prog) => (
              <span
                key={prog}
                className="rounded-full border border-border bg-background px-2.5 py-0.5 font-medium text-foreground/80"
              >
                {prog}
              </span>
            ))}
          </div>
        </div>
      </Section>

      {/* CTA */}
      <section className="px-4 py-16 sm:px-6">
        <Reveal>
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-primary px-6 py-11 text-center shadow-elevated sm:px-12 sm:py-14">
            <div aria-hidden className="absolute -top-24 -right-24 size-72 rounded-full bg-accent/20 blur-3xl" />
            <div aria-hidden className="absolute -bottom-24 -left-24 size-72 rounded-full bg-brand-gold/15 blur-3xl" />
            <BarChart3 className="mx-auto mb-3 size-9 text-accent" aria-hidden />
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Siap menerapkan POTENSI di institusi Anda?</h2>
            <p className="mx-auto mt-2.5 max-w-lg text-sm text-white/75 sm:text-base">
              Ajukan pendaftaran institusi dan mulai kelola assessment peminatan secara terarah.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-white text-primary shadow-none hover:bg-white/90">
                <Link to={ROUTES.registerInstitution}>
                  Daftarkan Institusi <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                <Link to={ROUTES.registrationStatus}>Cek Status Pengajuan</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  )
}

function Section({
  id,
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  id: string
  eyebrow: string
  title: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section id={id} className={`scroll-mt-20 px-4 py-16 sm:px-6 ${className ?? ''}`}>
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-1.5 text-xs font-bold tracking-widest text-accent-strong uppercase">{eyebrow}</p>
          <h2 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h2>
          {description ? <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">{description}</p> : null}
        </Reveal>
        {children}
      </div>
    </section>
  )
}

function TrackCard({
  icon: Icon,
  title,
  desc,
  tone,
}: {
  icon: LucideIcon
  title: string
  desc: string
  tone: 'primary' | 'accent'
}) {
  return (
    <Reveal>
      <div className="flex h-full items-start gap-4 rounded-2xl border border-border/70 bg-background/60 p-6 transition-shadow hover:shadow-elevated">
        <div
          className={
            tone === 'primary'
              ? 'flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground'
              : 'flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-white'
          }
        >
          <Icon className="size-5" aria-hidden />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
        </div>
      </div>
    </Reveal>
  )
}
