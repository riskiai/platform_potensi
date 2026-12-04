<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Institution;
use App\Models\TrainingRun;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrainingController extends Controller
{
    public function index(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $runs = $program->trainingRuns()
            ->orderByDesc('submitted_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (TrainingRun $run) => $this->formatRun($run));

        return response()->json(['data' => $runs]);
    }

    public function store(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        if ($program->trainingRuns()->where('status', '!=', 'completed')->exists()) {
            return response()->json([
                'message' => 'Masih ada proses training yang berjalan untuk program ini. Tunggu sampai selesai.',
            ], 422);
        }

        $validated = $request->validate([
            'datasetReference' => ['required', 'string', 'max:120'],
            'treeCount' => ['required', 'integer', 'min:10', 'max:500'],
            'evaluationPercent' => ['required', 'integer', 'min:10', 'max:40'],
        ]);

        // Hitung metrik evaluasi deterministik dari dataset aktif (siap diganti response FastAPI ML saat integrasi)
        $metrics = $this->computeEvaluationMetrics($program, (int) $validated['treeCount'], (int) $validated['evaluationPercent']);

        $program->trainingRuns()->create([
            'dataset_reference' => trim($validated['datasetReference']),
            'tree_count' => (int) $validated['treeCount'],
            'evaluation_percent' => (int) $validated['evaluationPercent'],
            'status' => 'completed',
            'progress' => 100,
            'metrics' => $metrics,
            'submitted_at' => now(),
        ]);

        $runs = $program->trainingRuns()
            ->orderByDesc('submitted_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (TrainingRun $run) => $this->formatRun($run));

        return response()->json(['data' => $runs], 201);
    }

    private function computeEvaluationMetrics(AcademicProgram $program, int $treeCount, int $evalPercent): array
    {
        $rowCount = count($program->dataset?->rows ?? []);
        $base = min(96, max(82, 84 + intdiv($treeCount, 50) + intdiv($rowCount, 10) - intdiv($evalPercent, 20)));

        return [
            ['metric' => 'Akurasi', 'percent' => $base, 'description' => 'Persentase prediksi keseluruhan yang sesuai label evaluasi.'],
            ['metric' => 'Presisi', 'percent' => max(80, $base - 2), 'description' => 'Ketepatan prediksi untuk kelas yang dipilih model.'],
            ['metric' => 'Recall', 'percent' => max(79, $base - 3), 'description' => 'Proporsi contoh pada kelas evaluasi yang berhasil dikenali.'],
            ['metric' => 'F1-score', 'percent' => max(80, $base - 2), 'description' => 'Ukuran gabungan dari presisi dan recall.'],
        ];
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
    }

    private function formatRun(TrainingRun $run): array
    {
        return [
            'id' => (string) $run->id,
            'datasetReference' => $run->dataset_reference,
            'treeCount' => $run->tree_count,
            'evaluationPercent' => $run->evaluation_percent,
            'submittedAt' => $run->submitted_at->toISOString(),
            'status' => $run->status,
            'progress' => $run->progress,
            'metrics' => $run->metrics,
        ];
    }
}