<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\AssessmentAttempt;
use App\Models\Institution;
use App\Models\User;
use App\Services\CosineSimilarityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParticipantAssessmentController extends Controller
{
    public function __construct(private readonly CosineSimilarityService $cosine) {}

    public function show(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $this->authorizeParticipantScope($request, $institution, $assessment);
        $questions = $this->resolveQuestions($assessment);

        $attempt = AssessmentAttempt::where('assessment_id', $assessment->id)
            ->where('participant_id', $user->id)
            ->first();

        $rawAnswers = $attempt?->answers ?? [];
        if ($attempt && ! $attempt->submitted_at) {
            $validById = collect($questions)->keyBy('id');
            $rawAnswers = collect($rawAnswers)
                ->filter(fn ($ans, $qId) => isset($validById[(string) $qId]))
                ->all();
        }

        return response()->json([
            'data' => $this->formatAttemptPayload($assessment, $questions, $rawAnswers, $attempt),
        ]);
    }

    public function saveAnswer(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $this->authorizeParticipantScope($request, $institution, $assessment);
        $questions = $this->resolveQuestions($assessment);

        $validated = $request->validate([
            'questionId' => ['required', 'string'],
            'text' => ['nullable', 'string'],
            'score' => ['required', 'integer', 'min:1', 'max:5'],
        ]);

        $attempt = AssessmentAttempt::firstOrNew([
            'assessment_id' => $assessment->id,
            'participant_id' => $user->id,
        ]);

        if ($attempt->submitted_at) {
            return response()->json(['message' => 'Jawaban sudah dikirim dan tidak dapat diubah.'], 422);
        }

        $question = collect($questions)->firstWhere('id', (string) $validated['questionId']);
        if (! $question) {
            return response()->json(['message' => 'Pertanyaan tidak ditemukan atau sudah berubah. Muat ulang asesmen.'], 422);
        }

        $answers = $attempt->answers ?? [];
        $answers[$question['id']] = [
            'code' => $question['code'],
            'trackName' => $question['category'],
            'text' => $question['text'],
            'weight' => $question['weight'],
            'score' => (int) $validated['score'],
        ];

        $attempt->institution_id = $institution->id;
        $attempt->assessment_name = $assessment->name;
        $attempt->answers = $answers;
        $attempt->save();

        return response()->json([
            'data' => $this->formatAttemptPayload($assessment, $questions, $answers, $attempt),
        ]);
    }

    public function submit(Request $request, Institution $institution, Assessment $assessment): JsonResponse
    {
        $user = $this->authorizeParticipantScope($request, $institution, $assessment);
        $questions = $this->resolveQuestions($assessment);

        $attempt = AssessmentAttempt::where('assessment_id', $assessment->id)
            ->where('participant_id', $user->id)
            ->first();

        if ($attempt && $attempt->submitted_at) {
            return response()->json([
                'data' => $this->formatAttemptPayload($assessment, $questions, $attempt->answers ?? [], $attempt),
            ]);
        }

        if (count($questions) === 0) {
            return response()->json(['message' => 'Asesmen belum memiliki pertanyaan.'], 422);
        }

        // Dukung pengiriman batch answers langsung saat submit maupun dari draf tersimpan
        $validated = $request->validate([
            'answers' => ['nullable', 'array'],
            'answers.*' => ['integer', 'min:1', 'max:5'],
        ]);

        $savedAnswers = $attempt?->answers ?? [];
        $incomingMap = $validated['answers'] ?? [];

        $mergedAnswers = [];
        $scoreMap = [];

        foreach ($questions as $q) {
            $qId = $q['id'];
            $score = null;

            if (isset($incomingMap[$qId])) {
                $score = (int) $incomingMap[$qId];
            } elseif (isset($savedAnswers[$qId]['score'])) {
                $score = (int) $savedAnswers[$qId]['score'];
            }

            if ($score === null || $score < 1 || $score > 5) {
                return response()->json(['message' => 'Lengkapi semua pertanyaan sebelum mengirim jawaban.'], 422);
            }

            $scoreMap[$qId] = $score;
            $mergedAnswers[$qId] = [
                'code' => $q['code'],
                'trackName' => $q['category'],
                'text' => $q['text'],
                'weight' => $q['weight'],
                'score' => $score,
            ];
        }

        // Hitung rekomendasi menggunakan Weighted / Standard Cosine Similarity dari model aktif Owner
        $recommendation = $this->cosine->evaluate($questions, $scoreMap);

        $attempt = AssessmentAttempt::updateOrCreate(
            [
                'assessment_id' => $assessment->id,
                'participant_id' => $user->id,
            ],
            [
                'institution_id' => $institution->id,
                'assessment_name' => $assessment->name,
                'answers' => $mergedAnswers,
                'recommendation' => $recommendation,
                'submitted_at' => now(),
            ]
        );

        return response()->json([
            'data' => $this->formatAttemptPayload($assessment, $questions, $mergedAnswers, $attempt),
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
            'code' => $ans['code'] ?? '',
            'trackName' => $ans['trackName'] ?? '',
            'text' => $ans['text'] ?? '',
            'weight' => isset($ans['weight']) ? (float) $ans['weight'] : 1.0,
            'score' => (int) ($ans['score'] ?? 0),
        ])->values();

        return response()->json([
            'data' => [
                'assessmentId' => (string) $attempt->assessment_id,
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

    private function authorizeParticipantScope(Request $request, Institution $institution, Assessment $assessment): User
    {
        $user = $request->user();
        abort_unless((int) $user->institution_id === (int) $institution->id || $user->isOwner(), 403, 'Akses ditolak.');

        $assessment->load(['program.tracks', 'questions']);
        abort_unless(
            $assessment->program && (int) $assessment->program->institution_id === (int) $institution->id && $assessment->status === 'published',
            404,
            'Asesmen tidak tersedia.'
        );

        if (! $user->isOwner() && ! $user->isInstitutionAdmin()) {
            abort_unless(
                $assessment->isAssignedToParticipant($user),
                403,
                'Anda tidak terdaftar pada asesmen ini.'
            );
        }

        return $user;
    }

    /**
     * Ambil daftar pertanyaan efektif dari Bank Soal Institusi (sesuai mode default/custom),
     * dengan fallback ke tabel legacy `assessment_questions` bila Bank Soal belum diisi.
     *
     * @return array<int, array{id:string, code:string, category:string, text:string, weight:float}>
     */
    private function resolveQuestions(Assessment $assessment): array
    {
        $bankQuestions = $assessment->resolveEffectiveBankQuestions();

        if ($bankQuestions->isNotEmpty()) {
            return $bankQuestions->map(fn ($q) => [
                'id' => (string) $q->id,
                'code' => $q->code,
                'category' => $q->track?->name ?? 'Umum',
                'text' => $q->text,
                'weight' => (float) $q->weight,
            ])->values()->all();
        }

        // Fallback untuk asesmen legacy
        $tracks = $assessment->program?->tracks ?? collect();
        $legacy = $assessment->questions;
        $trackCount = max(1, $tracks->count());
        $total = max(1, $legacy->count());

        return $legacy->values()->map(function ($q, int $idx) use ($tracks, $trackCount, $total) {
            $trackIdx = (int) floor(($idx * $trackCount) / $total);
            $trackName = $tracks->values()->get($trackIdx)?->name ?? 'Umum';

            return [
                'id' => (string) $q->id,
                'code' => 'q'.($idx + 1),
                'category' => $trackName,
                'text' => $q->text,
                'weight' => 1.0,
            ];
        })->all();
    }

    private function formatAttemptPayload(
        Assessment $assessment,
        array $questions,
        array $answers,
        ?AssessmentAttempt $attempt
    ): array {
        return [
            'assessment' => [
                'id' => (string) $assessment->id,
                'programId' => (string) $assessment->academic_program_id,
                'programName' => $assessment->program?->name ?? '',
                'name' => $assessment->name,
                'instructions' => $assessment->instructions ?? '',
                'status' => $assessment->status,
                'questions' => array_map(fn (array $q) => [
                    'id' => $q['id'],
                    'code' => $q['code'],
                    'trackName' => $q['category'],
                    'text' => $q['text'],
                    'weight' => $q['weight'],
                ], $questions),
            ],
            'answers' => empty($answers) ? (object) [] : $answers,
            'submittedAt' => $attempt?->submitted_at?->toISOString(),
            'recommendation' => $attempt?->recommendation,
        ];
    }
}
