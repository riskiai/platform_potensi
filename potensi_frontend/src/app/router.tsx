import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import type { UserRole } from '@/types/auth'
import { NAVIGATION } from '@/components/layout/navigation'
import { FullPageLoader } from '@/components/shared/FullPageLoader'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { RouteErrorPage } from '@/components/shared/RouteErrorPage'
import { GuestRoute, ProtectedRoute } from '@/features/auth/components/RouteGuards'
import { ROLE_HOME } from '@/features/auth/lib/role-home'
import { ModulePlaceholder } from '@/features/dashboard/pages/ModulePlaceholder'

/** Fase pengerjaan tiap role — hanya untuk teks placeholder. */
const ROLE_PHASE: Record<UserRole, string> = {
  platform_owner: 'Fase 4',
  institution_admin: 'Fase 5–6',
  participant: 'Fase 7',
}

/**
 * Route dashboard dibuat dari konfigurasi NAVIGATION.
 * Saat halaman asli selesai, ganti `ModulePlaceholder` di `PAGE_OVERRIDES`.
 */
const PAGE_LAZY: Partial<Record<string, NonNullable<RouteObject['lazy']>>> = {
  [ROUTES.participant.dashboard]: async () => ({ Component: (await import('@/features/participant/pages/ParticipantDashboardPage')).ParticipantDashboardPage }),
  [ROUTES.participant.profile]: async () => ({ Component: (await import('@/features/participant/pages/ParticipantProfilePage')).ParticipantProfilePage }),
  [ROUTES.participant.history]: async () => ({ Component: (await import('@/features/participant/pages/ParticipantAssessmentHistoryPage')).ParticipantAssessmentHistoryPage }),
  [ROUTES.participant.assessments]: async () => ({ Component: (await import('@/features/participant/pages/ParticipantAssessmentsPage')).ParticipantAssessmentsPage }),
  [ROUTES.owner.evaluation]: async () => ({ Component: (await import('@/features/owner/pages/ModelEvaluationPage')).ModelEvaluationPage }),
  [ROUTES.owner.models]: async () => ({ Component: (await import('@/features/owner/pages/ModelManagementPage')).ModelManagementPage }),
  [ROUTES.owner.training]: async () => ({ Component: (await import('@/features/owner/pages/TrainingPage')).TrainingPage }),
  [ROUTES.owner.datasets]: async () => ({ Component: (await import('@/features/owner/pages/DatasetsPage')).DatasetsPage }),
  [ROUTES.admin.settings]: async () => ({ Component: (await import('@/features/institution/pages/InstitutionSettingsPage')).InstitutionSettingsPage }),
  [ROUTES.admin.questions]: async () => ({ Component: (await import('@/features/institution/pages/InstitutionQuestionBankPage')).InstitutionQuestionBankPage }),
  [ROUTES.admin.participants]: async () => ({ Component: (await import('@/features/institution/pages/ParticipantsPage')).ParticipantsPage }),
  [ROUTES.owner.questions]: async () => ({ Component: (await import('@/features/owner/pages/QuestionBankPage')).QuestionBankPage }),
  [ROUTES.admin.assessments]: async () => ({ Component: (await import('@/features/institution/pages/AssessmentsPage')).AssessmentsPage }),
  [ROUTES.admin.tracks]: async () => ({ Component: (await import('@/features/institution/pages/AcademicTracksPage')).AcademicTracksPage }),
  [ROUTES.admin.programs]: async () => ({ Component: (await import('@/features/institution/pages/AcademicProgramsPage')).AcademicProgramsPage }),
  [ROUTES.admin.dashboard]: async () => ({ Component: (await import('@/features/institution/pages/InstitutionDashboardPage')).InstitutionDashboardPage }),
  [ROUTES.admin.institutionProfile]: async () => ({ Component: (await import('@/features/institution/pages/InstitutionProfilePage')).InstitutionProfilePage }),
  [ROUTES.owner.dashboard]: async () => ({ Component: (await import('@/features/owner/pages/OwnerDashboardPage')).OwnerDashboardPage }),
  [ROUTES.owner.institutionRequests]: async () => ({ Component: (await import('@/features/owner/pages/InstitutionRequestsPage')).InstitutionRequestsPage }),
  [ROUTES.owner.institutions]: async () => ({ Component: (await import('@/features/owner/pages/InstitutionsPage')).InstitutionsPage }),
  [ROUTES.owner.monitoring]: async () => ({ Component: (await import('@/features/owner/pages/MonitoringPage')).MonitoringPage }),
  [ROUTES.owner.profile]: async () => ({ Component: (await import('@/features/owner/pages/OwnerProfilePage')).OwnerProfilePage }),
}

const loadDashboardLayout = async () => ({
  Component: (await import('@/components/layout/DashboardLayout')).DashboardLayout,
})

function roleRoutes(role: UserRole): RouteObject {
  const home = ROLE_HOME[role]
  const items = NAVIGATION[role].flatMap((g) => g.items)
  return {
    element: <ProtectedRoute allow={[role]} />,
    children: [
      {
        path: home,
        lazy: loadDashboardLayout,
        children: [
          ...items.map((item) => {
            const lazyPage = PAGE_LAZY[item.path]
            return item.path === home
              ? lazyPage
                ? { index: true as const, lazy: lazyPage }
                : { index: true as const, element: <ModulePlaceholder title="Dashboard" phase={ROLE_PHASE[role]} /> }
              : {
                  path: item.path.slice(home.length + 1),
                  handle: { crumb: item.label },
                  ...(lazyPage ? { lazy: lazyPage } : { element: <ModulePlaceholder title={item.label} phase={ROLE_PHASE[role]} /> }),
                }
          }),
          ...(role === 'participant'
            ? [{
                path: 'riwayat/:assessmentId',
                handle: { crumb: 'Hasil Asesmen' },
                lazy: async () => ({ Component: (await import('@/features/participant/pages/ParticipantAssessmentResultPage')).ParticipantAssessmentResultPage }),
              }, {
                path: 'assessment/:assessmentId/isi',
                handle: { crumb: 'Isi Asesmen' },
                lazy: async () => ({ Component: (await import('@/features/participant/pages/ParticipantAssessmentFormPage')).ParticipantAssessmentFormPage }),
              }, {
                path: 'assessment/:assessmentId',
                handle: { crumb: 'Detail Asesmen' },
                lazy: async () => ({ Component: (await import('@/features/participant/pages/ParticipantAssessmentDetailPage')).ParticipantAssessmentDetailPage }),
              }]
            : []),
          ...(role === 'platform_owner'
            ? [{
                path: 'institusi/:tenantId',
                handle: { crumb: 'Detail Institusi' },
                lazy: async () => ({ Component: (await import('@/features/owner/pages/InstitutionDetailPage')).InstitutionDetailPage }),
              }]
            : []),
        ],
      },
    ],
  }
}

export const router = createBrowserRouter([
  { errorElement: <RouteErrorPage />, HydrateFallback: FullPageLoader, children: appRoutes() },
])

function appRoutes(): RouteObject[] {
  return [
  // Halaman publik (navbar + footer)
  {
    lazy: async () => ({ Component: (await import('@/components/layout/PublicLayout')).PublicLayout }),
    children: [
      { path: ROUTES.home, lazy: async () => ({ Component: (await import('@/features/landing/pages/LandingPage')).LandingPage }) },
      { path: ROUTES.registerInstitution, lazy: async () => ({ Component: (await import('@/features/registration/pages/RegisterInstitutionPage')).RegisterInstitutionPage }) },
      { path: ROUTES.registrationStatus, lazy: async () => ({ Component: (await import('@/features/registration/pages/RegistrationStatusPage')).RegistrationStatusPage }) },
    ],
  },

  {
    element: <GuestRoute />,
    children: [{ path: ROUTES.login, lazy: async () => ({ Component: (await import('@/features/auth/pages/LoginPage')).LoginPage }) }],
  },

  {
    path: ROUTES.forgotPassword,
    lazy: async () => ({
      Component: (await import('@/features/auth/pages/ChangePasswordPage')).ChangePasswordPage,
    }),
  },

  roleRoutes('platform_owner'),
  roleRoutes('institution_admin'),
  roleRoutes('participant'),

  // Galeri komponen — hanya saat development.
  ...(import.meta.env.DEV
    ? [
        {
          element: <ProtectedRoute />,
          children: [
            {
              lazy: loadDashboardLayout,
              children: [
                {
                  path: ROUTES.uiKit,
                  handle: { crumb: 'UI Kit' },
                  lazy: async () => ({ Component: (await import('@/features/dev/pages/UiKitPage')).UiKitPage }),
                },
              ],
            },
          ],
        },
      ]
    : []),

  { path: '*', element: <NotFoundPage /> },
  ]
}
