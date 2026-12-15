<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Assessment;
use App\Models\AssessmentAttempt;
use App\Models\Institution;
use App\Models\InstitutionQuestion;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AssessmentController extends Controller
{
    public function index(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $programQuestionCount = InstitutionQuestion::where('academic_program_id', $program->id)->count();
        $programParticipantCount = User::where('institution_id', $institution->id)
            ->where('role', 'participant')
            ->where('active', true)
            ->where('academic_program_id', $program->id)
            ->count();

        $assessments = $program->assessments()
            ->with(['questions', 'assignedQuestions:id', 'assignedParticipants:id'])
            ->orderBy('name')
            ->get()
            ->map(fn (Assessment $a) => $this->formatAssessment($a, $programQuestionCount, $programParticipantCount));

        return response()->json(['data' => $assessments]);
    }

    public function store(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('assessments')->where('academic_program_id', $program->id),
            ],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'questionSelectionMode' => ['nullable', Rule::in(['default', 'custom'])],
            'questionIds' => ['nullable', 'array'],
            'questionIds.*' => ['integer'],
            'participantSelectionMode' => ['nullable', Rule::in(['default', 'custom'])],
            'participantIds' => ['nullable', 'array'],
            'participantIds.*' => ['integer'],
        ], [
            'name.unique' => 'Nama asesmen sudah digunakan pada program ini.',
        ]);

        $questionMode = $validated['questionSelectionMode'] ?? 'default';
        $participantMode = $validated['participantSelectionMode'] ?? 'default';

        $validQuestionIds = $this->filterValidQuestionIds($program, $validated['questionIds'] ?? []);
        $validParticipantIds = $this->filterValidParticipantIds($institution, $program, $validated['participantIds'] ?? []);

        if ($questionMode === 'custom' && count($validQuestionIds) === 0) {
            return response()->json(['message' => 'Pilih minimal 1 soal dari Bank Soal program ini, atau gunakan mode default.'], 422);
        }
        if ($participantMode === 'custom' && count($validParticipantIds) === 0) {
            return response()->json(['message' => 'Pilih minimal 1 peserta aktif program ini, atau gunakan mode default.'], 422);
        }

        $assessment = DB::transaction(function () use (
            $program,
            $validated,
            $questionMode,
            $participantMode,
            $validQuestionIds,
            $validParticipantIds
        ): Assessment {
            $created = $program->assessments()->create([
                'name' => trim($validated['name']),
                'instructions' => trim($validated['instructions'] ?? ''),
                'status' => 'draft',
                'question_selection_mode' => $questionMode,
                'participant_selection_mode' => $participantMode,
            ]);

            $this->syncAssignments($created, $questionMode, $validQuestionIds, $participantMode, $validParticipantIds);

            return $created->load(['questions', 'assignedQuestions:id', 'assignedParticipants:id']);
        });

        return response()->json([
            'data' => $this->formatAssessmentWithCounts($assessment, $institution, $program),
        ], 201);
    }

    public function update(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): JsonResponse
    {
        $this->authorizeAssessment($request, $institution, $program, $assessment);

        if ($assessment->status === 'published') {
            return response()->json(['message' => 'Kembalikan asesmen ke draf sebelum mengubahnya.'], 422);
        }

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('assessments')
                    ->where('academic_program_id', $program->id)
                    ->ignore($assessment->id),
            ],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'questionSelectionMode' => ['nullable', Rule::in(['default', 'custom'])],
            'questionIds' => ['nullable', 'array'],
            'questionIds.*' => ['integer'],
            'participantSelectionMode' => ['nullable', Rule::in(['default', 'custom'])],
            'participantIds' => ['nullable', 'array'],
            'participantIds.*' => ['integer'],
        ], [
            'name.unique' => 'Nama asesmen sudah digunakan pada program ini.',
        ]);

        $questionMode = $validated['questionSelectionMode'] ?? $assessment->question_selection_mode ?? 'default';
        $participantMode = $validated['participantSelectionMode'] ?? $assessment->participant_selection_mode ?? 'default';

        $hasQuestionIds = array_key_exists('questionIds', $validated) || array_key_exists('questionSelectionMode', $validated);
        $hasParticipantIds = array_key_exists('participantIds', $validated) || array_key_exists('participantSelectionMode', $validated);

        $validQuestionIds = $hasQuestionIds
            ? $this->filterValidQuestionIds($program, $validated['questionIds'] ?? [])
            : $assessment->assignedQuestions()->pluck('institution_questions.id')->all();

        $validParticipantIds = $hasParticipantIds
            ? $this->filterValidParticipantIds($institution, $program, $validated['participantIds'] ?? [])
            : $assessment->assignedParticipants()->pluck('users.id')->all();

        if ($questionMode === 'custom' && count($validQuestionIds) === 0) {
            return response()->json(['message' => 'Pilih minimal 1 soal dari Bank Soal program ini, atau gunakan mode default.'], 422);
        }
        if ($participantMode === 'custom' && count($validParticipantIds) === 0) {
            return response()->json(['message' => 'Pilih minimal 1 peserta aktif program ini, atau gunakan mode default.'], 422);
        }

        DB::transaction(function () use (
            $assessment,
            $validated,
            $questionMode,
            $participantMode,
            $validQuestionIds,
            $validParticipantIds,
            $hasQuestionIds,
            $hasParticipantIds
        ): void {
            $assessment->update([
                'name' => trim($validated['name']),
                'instructions' => trim($validated['instructions'] ?? ''),
                'question_selection_mode' => $questionMode,
                'participant_selection_mode' => $participantMode,
            ]);

            if ($hasQuestionIds || $hasParticipantIds) {
                $this->syncAssignments($assessment, $questionMode, $validQuestionIds, $participantMode, $validParticipantIds);
            }
        });

        $assessment->load(['questions', 'assignedQuestions:id', 'assignedParticipants:id']);

        return response()->json([
            'data' => $this->formatAssessmentWithCounts($assessment, $institution, $program),
        ]);
    }

    public function setStatus(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): JsonResponse
    {
        $this->authorizeAssessment($request, $institution, $program, $assessment);

        $validated = $request->validate([
            'status' => ['required', 'in:draft,published'],
        ]);

        $assessment->update(['status' => $validated['status']]);
        $assessment->load(['questions', 'assignedQuestions:id', 'assignedParticipants:id']);

        return response()->json([
            'data' => $this->formatAssessmentWithCounts($assessment, $institution, $program),
        ]);
    }

    public function destroy(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): JsonResponse
    {
        $this->authorizeAssessment($request, $institution, $program, $assessment);

        if ($assessment->status === 'published') {
            return response()->json(['message' => 'Kembalikan asesmen ke draf sebelum menghapusnya.'], 422);
        }

        $assessment->delete();

        return response()->json(['message' => 'Asesmen berhasil dihapus.']);
    }

    /**
     * Endpoint untuk peserta melihat asesmen yang dipublikasikan & ditugaskan kepadanya.
     */
    public function listPublished(Request $request, Institution $institution): JsonResponse
    {
        $user = $request->user();
        abort_unless((int) $user->institution_id === (int) $institution->id || $user->isOwner(), 403, 'Akses ditolak.');

        $attemptsByAssessment = AssessmentAttempt::where('institution_id', $institution->id)
            ->where('participant_id', $user->id)
            ->get()
            ->keyBy('assessment_id');

        $items = Assessment::whereHas('program', fn ($q) => $q->where('institution_id', $institution->id))
            ->where('status', 'published')
            ->with(['program:id,name', 'questions:id,assessment_id'])
            ->orderBy('name')
            ->get()
            ->filter(fn (Assessment $a) => $user->isOwner() || $user->isInstitutionAdmin() || $a->isAssignedToParticipant($user))
            ->map(function (Assessment $a) use ($attemptsByAssessment) {
                $bankQuestions = $a->resolveEffectiveBankQuestions();
                $questionCount = $bankQuestions->isNotEmpty() ? $bankQuestions->count() : $a->questions->count();
                $attempt = $attemptsByAssessment->get($a->id);
                $answeredCount = $attempt ? count($attempt->answers ?? []) : 0;
                $attemptStatus = $attempt?->submitted_at
                    ? 'completed'
                    : ($answeredCount > 0 ? 'in_progress' : 'pending');

                return [
                    'id' => (string) $a->id,
                    'programId' => (string) $a->academic_program_id,
                    'name' => $a->name,
                    'instructions' => $a->instructions ?? '',
                    'programName' => $a->program->name,
                    'questionCount' => $questionCount,
                    'attemptStatus' => $attemptStatus,
                    'answeredCount' => $answeredCount,
                    'submittedAt' => $attempt?->submitted_at?->toISOString(),
                    'recommendation' => $attempt?->submitted_at ? $attempt->recommendation : null,
                ];
            })
            ->values();

        return response()->json(['data' => $items]);
    }

    private function filterValidQuestionIds(AcademicProgram $program, array $ids): array
    {
        $clean = array_values(array_unique(array_map('intval', $ids)));
        if (empty($clean)) {
            return [];
        }

        return InstitutionQuestion::where('academic_program_id', $program->id)
            ->whereIn('id', $clean)
            ->pluck('id')
            ->all();
    }

    private function filterValidParticipantIds(Institution $institution, AcademicProgram $program, array $ids): array
    {
        $clean = array_values(array_unique(array_map('intval', $ids)));
        if (empty($clean)) {
            return [];
        }

        return User::where('institution_id', $institution->id)
            ->where('role', 'participant')
            ->where('active', true)
            ->where('academic_program_id', $program->id)
            ->whereIn('id', $clean)
            ->pluck('id')
            ->all();
    }

    private function syncAssignments(
        Assessment $assessment,
        string $questionMode,
        array $validQuestionIds,
        string $participantMode,
        array $validParticipantIds
    ): void {
        if ($questionMode === 'custom') {
            $syncData = [];
            foreach (array_values($validQuestionIds) as $idx => $qId) {
                $syncData[$qId] = ['sort_order' => $idx + 1];
            }
            $assessment->assignedQuestions()->sync($syncData);
        } else {
            $assessment->assignedQuestions()->detach();
        }

        if ($participantMode === 'custom') {
            $assessment->assignedParticipants()->sync($validParticipantIds);
        } else {
            $assessment->assignedParticipants()->detach();
        }
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
    }

    private function authorizeAssessment(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): void
    {
        $this->authorizeProgram($request, $institution, $program);
        abort_unless((int) $assessment->academic_program_id === (int) $program->id, 404, 'Asesmen tidak ditemukan.');
    }

    private function formatAssessmentWithCounts(Assessment $a, Institution $institution, AcademicProgram $program): array
    {
        $programQuestionCount = InstitutionQuestion::where('academic_program_id', $program->id)->count();
        $programParticipantCount = User::where('institution_id', $institution->id)
            ->where('role', 'participant')
            ->where('active', true)
            ->where('academic_program_id', $program->id)
            ->count();

        return $this->formatAssessment($a, $programQuestionCount, $programParticipantCount);
    }

    private function formatAssessment(Assessment $a, int $programQuestionCount, int $programParticipantCount): array
    {
        $questionMode = $a->question_selection_mode ?? 'default';
        $participantMode = $a->participant_selection_mode ?? 'default';

        $assignedQuestionIds = $a->assignedQuestions->pluck('id')->map(fn ($id) => (string) $id)->values()->all();
        $assignedParticipantIds = $a->assignedParticipants->pluck('id')->map(fn ($id) => (string) $id)->values()->all();

        $effectiveQuestionCount = $questionMode === 'custom'
            ? count($assignedQuestionIds)
            : $programQuestionCount;

        $effectiveParticipantCount = $participantMode === 'custom'
            ? count($assignedParticipantIds)
            : $programParticipantCount;

        return [
            'id' => (string) $a->id,
            'programId' => (string) $a->academic_program_id,
            'name' => $a->name,
            'instructions' => $a->instructions ?? '',
            'status' => $a->status,
            'questionSelectionMode' => $questionMode,
            'questionIds' => $assignedQuestionIds,
            'assignedQuestionCount' => $effectiveQuestionCount,
            'participantSelectionMode' => $participantMode,
            'participantIds' => $assignedParticipantIds,
            'assignedParticipantCount' => $effectiveParticipantCount,
            'questions' => $a->questions->map(fn ($q) => [
                'id' => (string) $q->id,
                'text' => $q->text,
            ])->values(),
        ];
    }
}
