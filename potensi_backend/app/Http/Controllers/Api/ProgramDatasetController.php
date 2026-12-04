<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProgramDatasetController extends Controller
{
    public function show(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $dataset = $program->dataset;
        if (! $dataset) {
            return response()->json(['data' => null]);
        }

        return response()->json([
            'data' => [
                'fileName' => $dataset->file_name,
                'rows' => $dataset->rows,
                'savedAt' => $dataset->saved_at->toISOString(),
            ],
        ]);
    }

    public function store(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'fileName' => ['required', 'string', 'max:255'],
            'rows' => ['required', 'array', 'min:1'],
            'rows.*.scores' => ['required', 'array', 'size:5'],
            'rows.*.scores.*' => ['required', 'integer', 'between:1,5'],
            'rows.*.label' => ['required', 'string', 'min:1'],
        ]);

        $validLabels = $program->tracks()->pluck('name')->all();
        foreach ($validated['rows'] as $row) {
            if (! in_array($row['label'], $validLabels, true)) {
                return response()->json([
                    'message' => 'Jalur peminatan telah berubah. Periksa ulang file CSV.',
                ], 422);
            }
        }

        $savedAt = now();
        $dataset = $program->dataset()->updateOrCreate(
            ['academic_program_id' => $program->id],
            [
                'file_name' => trim($validated['fileName']),
                'rows' => $validated['rows'],
                'saved_at' => $savedAt,
            ]
        );

        return response()->json([
            'data' => [
                'fileName' => $dataset->file_name,
                'rows' => $dataset->rows,
                'savedAt' => $dataset->saved_at->toISOString(),
            ],
        ]);
    }

    public function destroy(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $program->dataset()?->delete();

        return response()->json(['message' => 'Dataset berhasil dihapus.']);
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
    }
}