export interface RecommendationNarrative {
  summary: string
  guidance: string
  isBalanced: boolean
}

export function buildRecommendationNarrative({
  recommendedTrack,
  confidencePercent,
  runnerUpTrack,
  runnerUpPercent,
  minGap = 5,
}: {
  recommendedTrack: string
  confidencePercent: number
  runnerUpTrack?: string | null
  runnerUpPercent?: number | null
  minGap?: number
}): RecommendationNarrative {
  const formattedScore = `${confidencePercent.toFixed(1)}%`
  const hasRunnerUp = !!runnerUpTrack && typeof runnerUpPercent === 'number'
  const gap = hasRunnerUp ? confidencePercent - runnerUpPercent : null
  const isBalanced = gap !== null && gap < minGap

  const summary = `Berdasarkan jawaban asesmen yang Anda kirimkan, minat dan kecenderungan Anda paling sesuai dengan peminatan ${recommendedTrack} dengan tingkat kecocokan ${formattedScore}.`

  const guidance = isBalanced
    ? `Kecenderungan Anda pada ${recommendedTrack} dan ${runnerUpTrack} cukup seimbang, sehingga keduanya layak dipertimbangkan bersama dosen pembimbing akademik.`
    : `Anda dapat menjadikan hasil ini sebagai acuan dalam memilih konsentrasi studi serta bahan diskusi bersama dosen pembimbing akademik.`

  return { summary, guidance, isBalanced }
}
