<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\AcademicTrack;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AcademicTrackController extends Controller
{
    public function index(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $tracks = $program->tracks()->orderBy('name')->get()->map(fn (AcademicTrack $t) => [
            'id' => (string) $t->id,
            'name' => $t->name,
            'description' => $t->description ?? '',
        ]);

        return response()->json(['data' => $tracks]);
    }

    public function store(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('academic_tracks')->where('academic_program_id', $program->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'name.unique' => 'Nama track sudah digunakan dalam program ini.',
        ]);

        $track = $program->tracks()->create([
            'name' => trim($validated['name']),
            'description' => trim($validated['description'] ?? ''),
        ]);

        return response()->json([
            'data' => [
                'id' => (string) $track->id,
                'name' => $track->name,
                'description' => $track->description ?? '',
            ],
        ], 201);
    }

    public function update(Request $request, Institution $institution, AcademicProgram $program, AcademicTrack $track): JsonResponse
    {
        $this->authorizeTrack($request, $institution, $program, $track);

        $validated = $request->validate([
            'name' => [
                'required', 'string', 'max:120',
                Rule::unique('academic_tracks')
                    ->where('academic_program_id', $program->id)
                    ->ignore($track->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'name.unique' => 'Nama track sudah digunakan dalam program ini.',
        ]);

        $track->update([
            'name' => trim($validated['name']),
            'description' => trim($validated['description'] ?? ''),
        ]);

        return response()->json([
            'data' => [
                'id' => (string) $track->id,
                'name' => $track->name,
                'description' => $track->description ?? '',
            ],
        ]);
    }

    public function destroy(Request $request, Institution $institution, AcademicProgram $program, AcademicTrack $track): JsonResponse
    {
        $this->authorizeTrack($request, $institution, $program, $track);
        $track->delete();

        return response()->json(['message' => 'Track berhasil dihapus.']);
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
    }

    private function authorizeTrack(Request $request, Institution $institution, AcademicProgram $program, AcademicTrack $track): void
    {
        $this->authorizeProgram($request, $institution, $program);
        abort_unless((int) $track->academic_program_id === (int) $program->id, 404, 'Track tidak ditemukan.');
    }
}