<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Institution;
use App\Models\TrainingRun;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ModelVersionController extends Controller
{
    public function index(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        return response()->json([
            'data' => $this->buildVersions($program),
        ]);
    }

    public function setActive(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'nextId' => ['nullable', 'string'],
            'expectedActiveId' => ['nullable', 'string'],
        ]);

        $nextId = $validated['nextId'] ?? null;
        $expectedActiveId = $validated['expectedActiveId'] ?? null;
        $currentActiveId = $program->active_model_id ? (string) $program->active_model_id : null;

        if ($currentActiveId !== $expectedActiveId && $currentActiveId !== $nextId) {
            return response()->json([
                'message' => 'Versi aktif sudah berubah. Tinjau ulang sebelum melanjutkan.',
            ], 409);
        }

        if ($nextId !== null) {
            $exists = $program->trainingRuns()
                ->where('id', $nextId)
                ->where('status', 'completed')
                ->exists();

            if (! $exists) {
                return response()->json([
                    'message' => 'Versi model belum tersedia.',
                ], 422);
            }
        }

        $program->update([
            'active_model_id' => $nextId !== null ? (int) $nextId : null,
        ]);

        return response()->json([
            'data' => $this->buildVersions($program->fresh()),
        ]);
    }

    private function buildVersions(AcademicProgram $program): array
    {
        $completed = $program->trainingRuns()
            ->where('status', 'completed')
            ->orderByDesc('submitted_at')
            ->orderByDesc('id')
            ->get();

        $total = $completed->count();
        $activeId = $program->active_model_id ? (string) $program->active_model_id : null;

        return $completed->values()->map(function (TrainingRun $run, int $index) use ($total, $activeId) {
            return [
                'id' => (string) $run->id,
                'datasetReference' => $run->dataset_reference,
                'treeCount' => $run->tree_count,
                'evaluationPercent' => $run->evaluation_percent,
                'submittedAt' => $run->submitted_at->toISOString(),
                'version' => $total - $index,
                'active' => (string) $run->id === $activeId,
                'metrics' => $run->metrics,
            ];
        })->all();
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
    }
}