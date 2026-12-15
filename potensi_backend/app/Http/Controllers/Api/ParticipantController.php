<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\AssessmentAttempt;
use App\Models\Institution;
use App\Models\InstitutionRegistration;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ParticipantController extends Controller
{
    public function index(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeAdmin($request, $institution);

        $query = User::with([
            'academicProgram:id,name',
            'assessmentAttempts' => fn ($q) => $q->whereNotNull('submitted_at')->orderByDesc('submitted_at'),
        ])
            ->where('institution_id', $institution->id)
            ->where('role', 'participant')
            ->orderBy('name');

        if ($request->filled('programId')) {
            $programId = $request->input('programId');
            if ($programId === 'unassigned') {
                $query->whereNull('academic_program_id');
            } else {
                $query->where('academic_program_id', (int) $programId);
            }
        }

        $participants = $query->get()->map(fn (User $u) => $this->formatParticipant($u, $institution));

        return response()->json(['data' => $participants]);
    }

    public function store(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeAdmin($request, $institution);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'position' => ['nullable', 'string', 'max:100'],
            'academicProgramId' => ['nullable', 'integer'],
            'programId' => ['nullable', 'integer'],
        ], [
            'email.unique' => 'Email sudah digunakan oleh pengguna lain.',
        ]);

        $programId = $this->resolveValidatedProgramId(
            $institution,
            $validated['academicProgramId'] ?? $validated['programId'] ?? null
        );
        if ($programId === false) {
            return response()->json(['message' => 'Program akademik tidak ditemukan pada institusi ini.'], 422);
        }

        $email = strtolower(trim($validated['email']));
        $reservedInReg = InstitutionRegistration::where('status', '!=', 'rejected')
            ->whereRaw('LOWER(admin_email) = ?', [$email])
            ->exists();

        if ($reservedInReg) {
            return response()->json(['message' => 'Email sudah digunakan pada pengajuan institusi.'], 422);
        }

        $participant = User::create([
            'institution_id' => $institution->id,
            'academic_program_id' => $programId,
            'name' => trim($validated['name']),
            'email' => $email,
            'password' => 'password',
            'role' => 'participant',
            'phone' => isset($validated['phone']) ? trim($validated['phone']) : null,
            'position' => isset($validated['position']) ? trim($validated['position']) : null,
            'active' => true,
        ])->load('academicProgram:id,name');

        return response()->json(['data' => $this->formatParticipant($participant, $institution)], 201);
    }

    public function update(Request $request, Institution $institution, User $participant): JsonResponse
    {
        $this->authorizeParticipant($request, $institution, $participant);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($participant->id),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'position' => ['nullable', 'string', 'max:100'],
            'academicProgramId' => ['nullable', 'integer'],
            'programId' => ['nullable', 'integer'],
        ], [
            'email.unique' => 'Email sudah digunakan oleh pengguna lain.',
        ]);

        $hasProgramInput = array_key_exists('academicProgramId', $validated) || array_key_exists('programId', $validated);
        $programId = $participant->academic_program_id;
        if ($hasProgramInput) {
            $resolved = $this->resolveValidatedProgramId(
                $institution,
                $validated['academicProgramId'] ?? $validated['programId'] ?? null
            );
            if ($resolved === false) {
                return response()->json(['message' => 'Program akademik tidak ditemukan pada institusi ini.'], 422);
            }
            $programId = $resolved;
        }

        $email = strtolower(trim($validated['email']));
        $reservedInReg = InstitutionRegistration::where('status', '!=', 'rejected')
            ->whereRaw('LOWER(admin_email) = ?', [$email])
            ->exists();

        if ($reservedInReg) {
            return response()->json(['message' => 'Email sudah digunakan pada pengajuan institusi.'], 422);
        }

        $participant->update([
            'academic_program_id' => $programId,
            'name' => trim($validated['name']),
            'email' => $email,
            'phone' => isset($validated['phone']) ? trim($validated['phone']) : null,
            'position' => isset($validated['position']) ? trim($validated['position']) : null,
        ]);

        $participant->load([
            'academicProgram:id,name',
            'assessmentAttempts' => fn ($q) => $q->whereNotNull('submitted_at')->orderByDesc('submitted_at'),
        ]);

        return response()->json(['data' => $this->formatParticipant($participant, $institution)]);
    }

    public function setActive(Request $request, Institution $institution, User $participant): JsonResponse
    {
        $this->authorizeParticipant($request, $institution, $participant);

        $validated = $request->validate([
            'active' => ['required', 'boolean'],
        ]);

        $participant->update(['active' => $validated['active']]);
        $participant->load([
            'academicProgram:id,name',
            'assessmentAttempts' => fn ($q) => $q->whereNotNull('submitted_at')->orderByDesc('submitted_at'),
        ]);

        return response()->json(['data' => $this->formatParticipant($participant, $institution)]);
    }

    /**
     * Daftar riwayat hasil rekomendasi Cosine Similarity milik 1 peserta (untuk Modal Detail Peserta Admin).
     */
    public function recommendations(Request $request, Institution $institution, User $participant): JsonResponse
    {
        $this->authorizeParticipant($request, $institution, $participant);

        $attempts = AssessmentAttempt::where('institution_id', $institution->id)
            ->where('participant_id', $participant->id)
            ->whereNotNull('submitted_at')
            ->orderByDesc('submitted_at')
            ->get()
            ->map(function (AssessmentAttempt $attempt) {
                $rec = is_array($attempt->recommendation) ? $attempt->recommendation : [];
                $answersCount = count($attempt->answers ?? []);

                return [
                    'id' => (string) $attempt->id,
                    'assessmentId' => (string) $attempt->assessment_id,
                    'assessmentName' => $attempt->assessment_name,
                    'submittedAt' => $attempt->submitted_at?->toISOString(),
                    'answeredCount' => $answersCount,
                    'totalQuestions' => $answersCount,
                    'recommendedTrack' => $rec['recommendedTrack'] ?? null,
                    'confidencePercent' => isset($rec['matchPercentage']) ? (float) $rec['matchPercentage'] : 0.0,
                    'algorithm' => $rec['algorithm'] ?? 'Cosine Similarity',
                    'modelCode' => $rec['modelCode'] ?? null,
                    'scores' => collect($rec['scores'] ?? [])->map(fn ($s) => [
                        'trackName' => $s['track'] ?? $s['trackName'] ?? '',
                        'cosine' => isset($s['similarity']) ? (float) $s['similarity'] : (float) ($s['cosine'] ?? 0),
                        'percent' => isset($s['percentage']) ? (float) $s['percentage'] : (float) ($s['percent'] ?? 0),
                    ])->values()->all(),
                    'narrative' => $rec['narrative'] ?? null,
                ];
            });

        return response()->json(['data' => $attempts]);
    }

    private function resolveValidatedProgramId(Institution $institution, mixed $rawId): int|null|false
    {
        if ($rawId === null || $rawId === '') {
            return null;
        }
        $program = AcademicProgram::where('id', (int) $rawId)
            ->where('institution_id', $institution->id)
            ->first();

        return $program ? $program->id : false;
    }

    private function authorizeAdmin(Request $request, Institution $institution): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
    }

    private function authorizeParticipant(Request $request, Institution $institution, User $participant): void
    {
        $this->authorizeAdmin($request, $institution);
        abort_unless(
            (int) $participant->institution_id === (int) $institution->id && $participant->role === 'participant',
            404,
            'Peserta tidak ditemukan.'
        );
    }

    private function formatParticipant(User $user, Institution $institution): array
    {
        $latestAttempt = $user->relationLoaded('assessmentAttempts') ? $user->assessmentAttempts->first() : null;
        $latestRec = null;
        if ($latestAttempt && is_array($latestAttempt->recommendation)) {
            $rec = $latestAttempt->recommendation;
            $latestRec = [
                'assessmentId' => (string) $latestAttempt->assessment_id,
                'assessmentName' => $latestAttempt->assessment_name,
                'submittedAt' => $latestAttempt->submitted_at?->toISOString(),
                'recommendedTrack' => $rec['recommendedTrack'] ?? null,
                'confidencePercent' => isset($rec['matchPercentage']) ? (float) $rec['matchPercentage'] : 0.0,
            ];
        }

        return [
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone ?? '',
            'position' => $user->position ?? '',
            'institutionId' => (string) $institution->id,
            'institutionName' => $institution->name,
            'academicProgramId' => $user->academic_program_id ? (string) $user->academic_program_id : null,
            'academicProgramName' => $user->academicProgram?->name,
            'active' => (bool) $user->active,
            'latestRecommendation' => $latestRec,
        ];
    }
}
