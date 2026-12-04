<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Assessment;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AssessmentController extends Controller
{
    public function index(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $assessments = $program->assessments()
            ->with('questions')
            ->orderBy('name')
            ->get()
            ->map(fn (Assessment $a) => $this->formatAssessment($a));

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
        ], [
            'name.unique' => 'Nama asesmen sudah digunakan pada program ini.',
        ]);

        $assessment = $program->assessments()->create([
            'name' => trim($validated['name']),
            'instructions' => trim($validated['instructions'] ?? ''),
            'status' => 'draft',
        ])->load('questions');

        return response()->json(['data' => $this->formatAssessment($assessment)], 201);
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
        ], [
            'name.unique' => 'Nama asesmen sudah digunakan pada program ini.',
        ]);

        $assessment->update([
            'name' => trim($validated['name']),
            'instructions' => trim($validated['instructions'] ?? ''),
        ]);

        return response()->json(['data' => $this->formatAssessment($assessment->load('questions'))]);
    }

    public function setStatus(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): JsonResponse
    {
        $this->authorizeAssessment($request, $institution, $program, $assessment);

        $validated = $request->validate([
            'status' => ['required', 'in:draft,published'],
        ]);

        $assessment->update(['status' => $validated['status']]);

        return response()->json(['data' => $this->formatAssessment($assessment->load('questions'))]);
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

    // Endpoint untuk peserta melihat asesmen yang sudah dipublikasikan di institusinya
    public function listPublished(Request $request, Institution $institution): JsonResponse
    {
        $user = $request->user();
        abort_unless((int) $user->institution_id === (int) $institution->id || $user->isOwner(), 403, 'Akses ditolak.');

        $items = Assessment::whereHas('program', fn ($q) => $q->where('institution_id', $institution->id))
            ->where('status', 'published')
            ->with(['program:id,name', 'questions:id,assessment_id'])
            ->orderBy('name')
            ->get()
            ->map(fn (Assessment $a) => [
                'id' => (string) $a->id,
                'name' => $a->name,
                'instructions' => $a->instructions ?? '',
                'programName' => $a->program->name,
                'questionCount' => $a->questions->count(),
            ]);

        return response()->json(['data' => $items]);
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

    private function formatAssessment(Assessment $a): array
    {
        return [
            'id' => (string) $a->id,
            'name' => $a->name,
            'instructions' => $a->instructions ?? '',
            'status' => $a->status,
            'questions' => $a->questions->map(fn ($q) => [
                'id' => (string) $q->id,
                'text' => $q->text,
            ])->values(),
        ];
    }
}