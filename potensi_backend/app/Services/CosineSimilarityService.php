<?php

namespace App\Services;

use App\Models\RecommendationModel;

class CosineSimilarityService
{
    /**
     * Ambil konfigurasi model aktif dari data master `recommendation_models`.
     */
    public function activeModel(): ?RecommendationModel
    {
        return RecommendationModel::where('active', true)->orderByDesc('updated_at')->first();
    }

    /**
     * Bangun struktur `target_profiles` dari daftar soal & daftar track.
     *
     * @param  array<int, array{id:string, category:string, weight:float}>  $questions
     * @param  array<int, array{key:string, category:string, profileName:string}>  $tracks
     * @return array<string, array{name:string, vector:array<int, int>}>
     */
    public function buildTargetProfiles(array $questions, array $tracks): array
    {
        $profiles = [];

        foreach ($tracks as $track) {
            $key = (string) ($track['key'] ?? $this->toKey($track['category'] ?? 'track'));
            $category = trim((string) ($track['category'] ?? ''));
            $profileName = trim((string) ($track['profileName'] ?? $category));

            $vector = [];
            foreach ($questions as $q) {
                $qCategory = trim((string) ($q['category'] ?? ''));
                $vector[] = strcasecmp($qCategory, $category) === 0 ? 5 : 1;
            }

            $profiles[$key] = [
                'name' => $profileName !== '' ? $profileName : $category,
                'vector' => $vector,
            ];
        }

        return $profiles;
    }

    /**
     * Hitung rekomendasi peminatan menggunakan Weighted / Standard Cosine Similarity.
     *
     * @param  array<int, array{id:string, category:string, weight?:float}>  $questions
     * @param  array<string, int|float>  $answers  Map questionId => score (1..5)
     * @param  array<int, array{key?:string, category:string, profileName?:string}>|null  $tracks
     * @param  bool|null  $forceUseWeights  Override konfigurasi model aktif (opsional untuk simulasi)
     */
    public function evaluate(
        array $questions,
        array $answers,
        ?array $tracks = null,
        ?bool $forceUseWeights = null,
        ?int $forceMinGap = null,
    ): array {
        $model = $this->activeModel();
        $useWeights = $forceUseWeights ?? ($model ? (bool) $model->use_weights : true);
        $minGap = $forceMinGap ?? ($model ? (int) $model->min_confidence_gap : 5);
        $modelName = $model?->name ?? ($useWeights ? 'Weighted Cosine Similarity' : 'Cosine Similarity Standar');
        $modelCode = $model?->code ?? 'v1.0';

        // Bangun daftar track unik secara otomatis dari soal jika tidak disediakan
        if ($tracks === null || count($tracks) === 0) {
            $seen = [];
            $tracks = [];
            foreach ($questions as $q) {
                $cat = trim((string) ($q['category'] ?? ''));
                if ($cat !== '' && ! isset($seen[strtolower($cat)])) {
                    $seen[strtolower($cat)] = true;
                    $tracks[] = [
                        'key' => $this->toKey($cat),
                        'category' => $cat,
                        'profileName' => $cat,
                    ];
                }
            }
        }

        if (count($questions) === 0 || count($tracks) === 0) {
            return [
                'algorithm' => $modelName,
                'modelCode' => $modelCode,
                'useWeights' => $useWeights,
                'recommendedTrack' => null,
                'matchPercentage' => 0.0,
                'scores' => [],
                'narrative' => null,
            ];
        }

        $scores = [];
        foreach ($tracks as $track) {
            $category = trim((string) ($track['category'] ?? ''));
            $profileName = trim((string) ($track['profileName'] ?? $category));
            $key = (string) ($track['key'] ?? $this->toKey($category));

            $dot = 0.0;
            $normUser = 0.0;
            $normTarget = 0.0;

            foreach ($questions as $q) {
                $qId = (string) $q['id'];
                $w = $useWeights ? (float) ($q['weight'] ?? 1.0) : 1.0;
                $rawScore = isset($answers[$qId]) ? (float) $answers[$qId] : 3.0;
                $rawTarget = strcasecmp(trim((string) ($q['category'] ?? '')), $category) === 0 ? 5.0 : 1.0;

                $u = $rawScore * $w;
                $v = $rawTarget * $w;

                $dot += $u * $v;
                $normUser += $u * $u;
                $normTarget += $v * $v;
            }

            $denom = sqrt($normUser) * sqrt($normTarget);
            $cosine = $denom > 0.0 ? ($dot / $denom) : 0.0;
            $roundedCos = round($cosine, 3);
            $percent = round($cosine * 100, 1);

            $scores[] = [
                'key' => $key,
                'track' => $profileName !== '' ? $profileName : $category,
                'category' => $category,
                'similarity' => $roundedCos,
                'percentage' => $percent,
            ];
        }

        usort($scores, fn (array $a, array $b) => $b['similarity'] <=> $a['similarity']);

        $top = $scores[0];
        $runnerUp = $scores[1] ?? null;

        return [
            'algorithm' => $modelName,
            'modelCode' => $modelCode,
            'useWeights' => $useWeights,
            'recommendedTrack' => $top['track'],
            'matchPercentage' => $top['percentage'],
            'scores' => $scores,
            'narrative' => $this->buildNarrative(
                $top['track'],
                $top['percentage'],
                $runnerUp['track'] ?? null,
                $runnerUp['percentage'] ?? null,
                $minGap
            ),
        ];
    }

    public function buildNarrative(
        string $recommendedTrack,
        float $confidencePercent,
        ?string $runnerUpTrack = null,
        ?float $runnerUpPercent = null,
        int $minGap = 5
    ): array {
        $formattedScore = number_format($confidencePercent, 1).'%';
        $isBalanced = $runnerUpTrack !== null
            && $runnerUpPercent !== null
            && ($confidencePercent - $runnerUpPercent) < $minGap;

        $summary = "Berdasarkan jawaban asesmen yang Anda kirimkan, minat dan kecenderungan Anda paling sesuai dengan peminatan {$recommendedTrack} dengan tingkat kecocokan {$formattedScore}.";

        $guidance = $isBalanced
            ? "Kecenderungan Anda pada {$recommendedTrack} dan {$runnerUpTrack} cukup seimbang, sehingga keduanya layak dipertimbangkan bersama dosen pembimbing akademik."
            : 'Anda dapat menjadikan hasil ini sebagai acuan dalam memilih konsentrasi studi serta bahan diskusi bersama dosen pembimbing akademik.';

        return [
            'summary' => $summary,
            'guidance' => $guidance,
            'isBalanced' => $isBalanced,
        ];
    }

    public function toKey(string $label): string
    {
        $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '_', $label) ?? ''));
        $slug = trim($slug, '_');

        return $slug !== '' ? $slug : 'track';
    }
}
