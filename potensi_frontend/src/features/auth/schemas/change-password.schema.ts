import { z } from 'zod'

export const changePasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, 'Email akun wajib diisi.')
      .email('Format email tidak valid.'),
    currentPassword: z.string().min(1, 'Kata sandi lama wajib diisi.'),
    newPassword: z.string().min(8, 'Kata sandi baru minimal 8 karakter.'),
    newPasswordConfirmation: z.string().min(1, 'Konfirmasi kata sandi baru wajib diisi.'),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'Kata sandi baru harus berbeda dari kata sandi lama.',
  })
  .refine((data) => data.newPassword === data.newPasswordConfirmation, {
    path: ['newPasswordConfirmation'],
    message: 'Konfirmasi kata sandi baru tidak cocok.',
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
