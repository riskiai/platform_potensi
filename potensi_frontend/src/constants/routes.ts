/** Satu sumber kebenaran untuk semua path aplikasi. */
export const ROUTES = {
  home: '/',
  login: '/login',
  forgotPassword: '/lupa-kata-sandi',
  registerInstitution: '/registrasi-institusi',
  registrationStatus: '/status-registrasi',
  uiKit: '/ui-kit',

  owner: {
    dashboard: '/owner',
    institutionRequests: '/owner/permintaan-institusi',
    institutions: '/owner/institusi',
    questions: '/owner/bank-soal',
    datasets: '/owner/dataset',
    training: '/owner/training-model',
    evaluation: '/owner/evaluasi-model',
    models: '/owner/model',
    monitoring: '/owner/monitoring',
    profile: '/owner/profil',
  },

  admin: {
    dashboard: '/admin',
    institutionProfile: '/admin/profil-institusi',
    programs: '/admin/program-akademik',
    tracks: '/admin/track-akademik',
    assessments: '/admin/assessment',
    participants: '/admin/peserta',
    results: '/admin/hasil-rekomendasi',
    settings: '/admin/pengaturan',
  },

  participant: {
    dashboard: '/peserta',
    assessments: '/peserta/assessment',
    history: '/peserta/riwayat',
    profile: '/peserta/profil',
  },
} as const

export const participantAssessmentResultPath = (assessmentId: string) =>
  ROUTES.participant.history + '/' + encodeURIComponent(assessmentId)
