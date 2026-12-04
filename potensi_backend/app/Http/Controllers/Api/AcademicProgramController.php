<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AcademicProgramController extends Controller
{
    public function index(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeInstitution($request, $institution);

        $programs = $institution->academicPrograms()
            ->orderBy('name')
            ->get()
            ->map(fn (AcademicProgram $p) => $this->formatProgram($p));

        return response()->json(['data' => $programs]);
    }

    public function store(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeInstitution($request, $institution);

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('academic_programs')->where('institution_id', $institution->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'name.unique' => 'Nama program sudah digunakan di institusi ini.',
        ]);

        $program = $institution->academicPrograms()->create([
            'name' => trim($validated['name']),
            'description' => trim($validated['description'] ?? ''),
        ]);

        return response()->json(['data' => $this->formatProgram($program)], 201);
    }

    public function update(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('academic_programs')
                    ->where('institution_id', $institution->id)
                    ->ignore($program->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'name.unique' => 'Nama program sudah digunakan di institusi ini.',
        ]);

        $program->update([
            'name' => trim($validated['name']),
            'description' => trim($validated['description'] ?? ''),
        ]);

        return response()->json(['data' => $this->formatProgram($program)]);
    }

    public function destroy(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        if ($program->dataset()->exists()) {
            return response()->json(['message' => 'Hapus dataset pada program ini terlebih dahulu.'], 422);
        }
        if ($program->assessments()->exists()) {
            return response()->json(['message' => 'Hapus asesmen pada program ini terlebih dahulu.'], 422);
        }
        if ($program->tracks()->exists()) {
            return response()->json(['message' => 'Hapus track pada program ini terlebih dahulu.'], 422);
        }

        $program->delete();

        return response()->json(['message' => 'Program akademik berhasil dihapus.']);
    }

    private function authorizeInstitution(Request $request, Institution $institution): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $this->authorizeInstitution($request, $institution);
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
    }

    private function formatProgram(AcademicProgram $p): array
    {
        return [
            'id' => (string) $p->id,
            'name' => $p->name,
            'description' => $p->description ?? '',
            'activeModelId' => $p->active_model_id ? (string) $p->active_model_id : null,
        ];
    }
}