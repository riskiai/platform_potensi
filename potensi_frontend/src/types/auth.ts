export type UserRole = 'platform_owner' | 'institution_admin' | 'participant'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  institutionId?: string
  institutionName?: string
  academicProgramId?: string
  academicProgramName?: string
}

export interface LoginPayload {
  /** Email, NIM, atau NIDN — backend yang menentukan jenis akun & role. */
  identifier: string
  password: string
  remember: boolean
}

export interface AuthSession {
  token: string
  user: AuthUser
}

export interface ChangePasswordPayload {
  email: string
  currentPassword: string
  newPassword: string
  newPasswordConfirmation: string
}
