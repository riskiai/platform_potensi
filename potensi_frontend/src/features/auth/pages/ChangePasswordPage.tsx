import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
} from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/brand/Logo'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { APP_NAME, APP_TAGLINE } from '@/constants/app'
import { ROUTES } from '@/constants/routes'
import { authService } from '@/services/auth.service'
import type { ApiError } from '@/types/api'
import { useAuth } from '../hooks/useAuth'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../schemas/change-password.schema'

const CURRENT_YEAR = new Date().getFullYear()

const FIELD_MAP: Record<string, keyof ChangePasswordFormValues> = {
  email: 'email',
  current_password: 'currentPassword',
  new_password: 'newPassword',
  new_password_confirmation: 'newPasswordConfirmation',
}

export function ChangePasswordPage() {
  const { user, signOut } = useAuth()
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [updatedEmail, setUpdatedEmail] = useState<string | null>(null)

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      email: user?.email ?? '',
      currentPassword: '',
      newPassword: '',
      newPasswordConfirmation: '',
    },
  })
  const { errors } = form.formState

  const mutation = useMutation<{ message: string }, ApiError, ChangePasswordFormValues>({
    mutationFn: (values) => authService.changePassword(values),
    onSuccess: (res, values) => {
      const normalized = values.email.trim()
      setUpdatedEmail(normalized)
      toast.success(res.message)
      if (user && user.email.toLowerCase() === normalized.toLowerCase()) {
        void signOut()
      }
    },
    onError: (error) => {
      if (error.fieldErrors) {
        for (const [apiKey, messages] of Object.entries(error.fieldErrors)) {
          const field = FIELD_MAP[apiKey]
          if (field && messages?.[0]) {
            form.setError(field, { message: messages[0] })
          }
        }
      }
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    mutation.mutate(values)
  })

  const hasFieldErrors = Object.keys(FIELD_MAP).some(
    (apiKey) => mutation.error?.fieldErrors?.[apiKey]?.length,
  )

  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden px-4 py-10 sm:px-8">
      {/* Dekorasi latar halus */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 h-[480px] w-[880px] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl" />
        <div className="absolute right-[-120px] bottom-[-160px] h-[360px] w-[360px] rounded-full bg-accent/[0.08] blur-3xl" />
      </div>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="flex w-full max-w-[460px] flex-col items-center"
      >
        {/* Identitas brand */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-16 items-center justify-center rounded-2xl bg-surface shadow-elevated ring-1 ring-border/60">
            <Logo variant="mark" className="h-10" />
          </div>
          <h1 className="flex items-center gap-1.5 text-[28px] leading-9 font-extrabold text-primary">
            {APP_NAME}
            <span className="mt-1 size-2 rounded-full bg-accent" aria-hidden />
          </h1>
          <p className="mt-1 text-sm font-medium text-muted-foreground">{APP_TAGLINE}</p>
        </div>

        {/* Kartu ubah kata sandi */}
        <section
          aria-labelledby="change-password-title"
          className="w-full rounded-2xl border border-border/60 bg-surface p-6 shadow-elevated sm:p-8"
        >
          {updatedEmail ? (
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-success text-success-foreground">
                <CheckCircle2 className="size-7" aria-hidden />
              </div>
              <h2 id="change-password-title" className="text-xl font-bold text-foreground">
                Kata sandi diperbarui
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Kata sandi untuk akun <strong className="font-semibold text-foreground">{updatedEmail}</strong> berhasil
                diganti. Silakan masuk kembali menggunakan kata sandi baru Anda.
              </p>
              <Button asChild size="lg" className="mt-6 w-full">
                <Link to={ROUTES.login}>
                  Masuk Sekarang <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h2 id="change-password-title" className="text-xl font-bold text-foreground">
                  Ubah kata sandi
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Masukkan email akun, kata sandi lama, lalu tentukan kata sandi baru Anda.
                </p>
              </div>

              <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                {mutation.isError && !hasFieldErrors ? (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden />
                    <p className="font-medium">{mutation.error.message}</p>
                  </Alert>
                ) : null}

                {/* Email akun */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cp-email">Email Akun</Label>
                  <div className="relative">
                    <AtSign
                      className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      id="cp-email"
                      type="email"
                      autoComplete="username"
                      autoFocus
                      placeholder="nama@kampus.ac.id"
                      className="pl-11"
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'cp-email-error' : undefined}
                      {...form.register('email')}
                    />
                  </div>
                  {errors.email ? (
                    <p id="cp-email-error" className="text-xs font-medium text-destructive">
                      {errors.email.message}
                    </p>
                  ) : null}
                </div>

                {/* Kata sandi lama */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cp-current">Kata Sandi Lama</Label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      id="cp-current"
                      type={showCurrent ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Masukkan kata sandi sebelumnya"
                      className="px-11"
                      aria-invalid={!!errors.currentPassword}
                      aria-describedby={errors.currentPassword ? 'cp-current-error' : undefined}
                      {...form.register('currentPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((v) => !v)}
                      className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/25"
                      aria-label={showCurrent ? 'Sembunyikan kata sandi lama' : 'Tampilkan kata sandi lama'}
                      aria-pressed={showCurrent}
                    >
                      {showCurrent ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                    </button>
                  </div>
                  {errors.currentPassword ? (
                    <p id="cp-current-error" className="text-xs font-medium text-destructive">
                      {errors.currentPassword.message}
                    </p>
                  ) : null}
                </div>

                {/* Kata sandi baru */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cp-new">Kata Sandi Baru</Label>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      id="cp-new"
                      type={showNew ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimal 8 karakter"
                      className="px-11"
                      aria-invalid={!!errors.newPassword}
                      aria-describedby={errors.newPassword ? 'cp-new-error' : undefined}
                      {...form.register('newPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/25"
                      aria-label={showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                      aria-pressed={showNew}
                    >
                      {showNew ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                    </button>
                  </div>
                  {errors.newPassword ? (
                    <p id="cp-new-error" className="text-xs font-medium text-destructive">
                      {errors.newPassword.message}
                    </p>
                  ) : null}
                </div>

                {/* Konfirmasi kata sandi baru */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cp-confirm">Konfirmasi Kata Sandi Baru</Label>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      id="cp-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Ulangi kata sandi baru"
                      className="px-11"
                      aria-invalid={!!errors.newPasswordConfirmation}
                      aria-describedby={errors.newPasswordConfirmation ? 'cp-confirm-error' : undefined}
                      {...form.register('newPasswordConfirmation')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-ring/25"
                      aria-label={showConfirm ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                      aria-pressed={showConfirm}
                    >
                      {showConfirm ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                    </button>
                  </div>
                  {errors.newPasswordConfirmation ? (
                    <p id="cp-confirm-error" className="text-xs font-medium text-destructive">
                      {errors.newPasswordConfirmation.message}
                    </p>
                  ) : null}
                </div>

                <Button type="submit" size="lg" className="mt-2 w-full" loading={mutation.isPending}>
                  {mutation.isPending ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}
                  {!mutation.isPending ? <ArrowRight aria-hidden /> : null}
                </Button>
              </form>

              <div className="mt-6 flex justify-center border-t border-border pt-5">
                <Link
                  to={ROUTES.login}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:underline"
                >
                  <ArrowLeft className="size-4" aria-hidden /> Kembali ke halaman Masuk
                </Link>
              </div>
            </>
          )}
        </section>

        <p className="mt-6 text-center text-xs text-muted-foreground/80">
          © {CURRENT_YEAR} {APP_NAME}. Platform Rekomendasi Peminatan Akademik.
        </p>
      </motion.main>
    </div>
  )
}
