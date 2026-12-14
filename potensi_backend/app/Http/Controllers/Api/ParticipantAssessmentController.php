<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\AssessmentAttempt;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParticipantAssessmentController extends Controller
{
    public function show(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $this->authorizeParticipantScope($request, $institution, $assessment);

        $attempt = AssessmentAttempt::where('assessment_id', $assessment->id)
            ->where('participant_id', $user->id)
            ->first();

        $rawAnswers = $attempt?->answers ?? [];
        if ($attempt && ! $attempt->submitted_at) {
            $validQuestions = $assessment->questions->keyBy(fn ($q) => (string) $q->id);
            $rawAnswers = collect($rawAnswers)
                ->filter(fn ($ans, $qId) => isset($validQuestions[$qId]) && ($ans['text'] ?? '') === $validQuestions[$qId]->text)
                ->all();
        }

        return response()->json([
            'data' => $this->formatAttemptPayload($assessment, $rawAnswers, $attempt),
        ]);
    }

    public function saveAnswer(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $this->authorizeParticipantScope($request, $institution, $assessment);

        $validated = $request->validate([
            'questionId' => ['required', 'string'],
            'text' => ['required', 'string'],
            'score' => ['required', 'integer', 'min:1', 'max:5'],
        ]);

        $attempt = AssessmentAttempt::firstOrNew([
            'assessment_id' => $assessment->id,
            'participant_id' => $user->id,
        ]);

        if ($attempt->submitted_at) {
            return response()->json(['message' => 'Jawaban sudah dikirim dan tidak dapat diubah.'], 422);
        }

        $question = $assessment->questions->firstWhere('id', (int) $validated['questionId']);
        if (! $question || $question->text !== $validated['text']) {
            return response()->json(['message' => 'Pertanyaan berubah. Muat ulang asesmen.'], 422);
        }

        $answers = $attempt->answers ?? [];
        $answers[(string) $question->id] = [
            'text' => $question->text,
            'score' => (int) $validated['score'],
        ];

        $attempt->institution_id = $institution->id;
        $attempt->assessment_name = $assessment->name;
        $attempt->answers = $answers;
        $attempt->save();

        return response()->json([
            'data' => $this->formatAttemptPayload($assessment, $answers, $attempt),
        ]);
    }

    public function submit(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $this->authorizeParticipantScope($request, $institution, $assessment);

        $attempt = AssessmentAttempt::where('assessment_id', $assessment->id)
            ->where('participant_id', $user->id)
            ->first();

        if ($attempt && $attempt->submitted_at) {
            return response()->json([
                'data' => $this->formatAttemptPayload($assessment, $attempt->answers ?? [], $attempt),
            ]);
        }

        $questions = $assessment->questions;
        $savedAnswers = $attempt?->answers ?? [];

        if ($questions->isEmpty() || $questions->contains(fn ($q) => (($savedAnswers[(string) $q->id]['text'] ?? null) !== $q->text))) {
            return response()->json(['message' => 'Jawab semua pertanyaan yang tersedia sebelum mengirim.'], 422);
        }

        $orderedAnswers = [];
        $userVector = [];
        foreach ($questions as $q) {
            $entry = $savedAnswers[(string) $q->id];
            $orderedAnswers[(string) $q->id] = $entry;
            $userVector[] = (float) $entry['score'];
        }

        $recommendation = $this->computeRecommendation($assessment, $userVector);

        if (! $attempt) {
            $attempt = new AssessmentAttempt([
                'assessment_id' => $assessment->id,
                'participant_id' => $user->id,
            ]);
        }

        $attempt->institution_id = $institution->id;
        $attempt->assessment_name = $assessment->name;
        $attempt->answers = $orderedAnswers;
        $attempt->recommendation = $recommendation;
        $attempt->submitted_at = now();
        $attempt->save();

        return response()->json([
            'data' => $this->formatAttemptPayload($assessment, $orderedAnswers, $attempt),
        ]);
    }

    public function result(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $request->user();
        abort_unless((int) $user->institution_id === (int) $institution->id || $user->isOwner(), 403, 'Akses ditolak.');

        $attempt = AssessmentAttempt::where('institution_id', $institution->id)
            ->where('assessment_id', $assessment->id)
            ->where('participant_id', $user->id)
            ->whereNotNull('submitted_at')
            ->first();

        if (! $attempt) {
            return response()->json(['data' => null]);
        }

        $answersList = collect($attempt->answers ?? [])->map(fn ($ans, $id) => [
            'id' => (string) $id,
            'text' => $ans['text'] ?? '',
            'score' => (int) ($ans['score'] ?? 0),
        ])->values();

        return response()->json([
            'data' => [
                'assessmentName' => $attempt->assessment_name,
                'submittedAt' => $attempt->submitted_at->toISOString(),
                'answers' => $answersList,
                'recommendation' => $attempt->recommendation,
            ],
        ]);
    }

    public function history(Request $request, Institution $institution): JsonResponse
    {
        $user = $request->user();
        abort_unless((int) $user->institution_id === (int) $institution->id || $user->isOwner(), 403, 'Akses ditolak.');

        $items = AssessmentAttempt::where('institution_id', $institution->id)
            ->where('participant_id', $user->id)
            ->whereNotNull('submitted_at')
            ->orderByDesc('submitted_at')
            ->get()
            ->map(fn (AssessmentAttempt $row) => [
                'assessmentId' => (string) $row->assessment_id,
                'assessmentName' => $row->assessment_name,
                'submittedAt' => $row->submitted_at->toISOString(),
                'answerCount' => count($row->answers ?? []),
                'recommendation' => $row->recommendation,
            ]);

        return response()->json(['data' => $items]);
    }

    private function authorizeParticipantScope(Request $request, Institution $institution, Assessment $assessment)
    {
        $user = $request->user();
        abort_unless((int) $user->institution_id === (int) $institution->id || $user->isOwner(), 403, 'Akses ditolak.');

        $assessment->load(['program.tracks', 'program.dataset', 'questions']);
        abort_unless(
            $assessment->program && (int) $assessment->program->institution_id === (int) $institution->id && $assessment->status === 'published',
            404,
            'Asesmen tidak tersedia.'
        );

        return $user;
    }

    private function formatAttemptPayload(Assessment $assessment, array $answers, ?AssessmentAttempt $attempt): array
    {
        return [
            'assessment' => [
                'id' => (string) $assessment->id,
                'name' => $assessment->name,
                'instructions' => $assessment->instructions ?? '',
                'status' => $assessment->status,
                'questions' => $assessment->questions->map(fn ($q) => [
                    'id' => (string) $q->id,
                    'text' => $q->text,
                ])->values(),
            ],
            'answers' => empty($answers) ? (object) [] : $answers,
            'submittedAt' => $attempt?->submitted_at?->toISOString(),
            'recommendation' => $attempt?->recommendation,
        ];
    }

    private function computeRecommendation(Assessment $assessment, array $userVector): array
    {
        $program = $assessment->program;
        $dim = count($userVector);
        $profiles = [];

        // 1. Hitung centroid profil referensi dari dataset program jika tersedia
        $datasetRows = $program?->dataset?->rows ?? [];
        if (is_array($datasetRows) && count($datasetRows) > 0) {
            $grouped = [];
            foreach ($datasetRows as $row) {
                $label = trim((string) ($row['label'] ?? ''));
                $scores = $row['scores'] ?? [];
                if ($label !== '' && is_array($scores) && count($scores) > 0) {
                    $grouped[$label][] = array_map('floatval', $scores);
                }
            }
            foreach ($grouped as $label => $vectors) {
                $centroid = array_fill(0, $dim, 0.0);
                foreach ($vectors as $vec) {
                    for ($i = 0; $i < $dim; $i++) {
                        $centroid[$i] += $vec[$i] ?? 3.0;
                    }
                }
                $count = count($vectors);
                $profiles[$label] = array_map(fn ($v) => $v / $count, $centroid);
            }
        }

        // 2. Fallback ke academic tracks program (baseline Cosine Similarity cold-start)
        if (empty($profiles)) {
            $tracks = $program?->tracks ?? collect();
            if ($tracks->isNotEmpty()) {
                $trackCount = $tracks->count();
                foreach ($tracks->values() as $idx => $track) {
                    $vec = [];
                    for ($i = 0; $i < $dim; $i++) {
                        $bucket = (int) floor(($i * $trackCount) / max(1, $dim));
                        $vec[] = ($bucket === $idx) ? 5.0 : 2.0;
                    }
                    $profiles[$track->name] = $vec;
                }
            } else {
                // Default MVP Informatika: Data Science vs Network
                $profiles['Data Science'] = array_map(fn ($i) => $i < ceil($dim / 2) ? 5.0 : 2.0, range(0, $dim - 1));
                $profiles['Network'] = array_map(fn ($i) => $i >= ceil($dim / 2) ? 5.0 : 2.0, range(0, $dim - 1));
            }
        }

        $scores = [];
        foreach ($profiles as $trackName => $refVector) {
            $similarity = $this->cosineSimilarity($userVector, $refVector);
            $scores[] = [
                'track' => $trackName,
                'similarity' => round($similarity, 4),
                'percentage' => (int) round($similarity * 100),
            ];
        }

        usort($scores, fn ($a, $b) => $b['similarity'] <=> $a['similarity']);
        $top = $scores[0] ?? null;

        return [
            'algorithm' => 'cosine_similarity',
            'recommendedTrack' => $top['track'] ?? null,
            'matchPercentage' => $top['percentage'] ?? 0,
            'scores' => $scores,
        ];
    }

    private function cosineSimilarity(array $a, array $b): float
    {
        $dot = 0.0;
        $normA = 0.0;
        $normB = 0.0;
        $len = min(count($a), count($b));

        for ($i = 0; $i < $len; $i++) {
            $dot += $a[$i] * $b[$i];
            $normA += $a[$i] ** 2;
            $normB += $b[$i] ** 2;
        }

        if ($normA <= 0.0 || $normB <= 0.0) {
            return 0.0;
        }

        return max(0.0, min(1.0, $dot / (sqrt($normA) * sqrt($normB))));
    }
}
