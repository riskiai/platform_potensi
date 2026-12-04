<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\Assessment;
use App\Models\AssessmentQuestion;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AssessmentQuestionController extends Controller
{
    public function store(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): JsonResponse
    {
        $this->authorizeEditable($request, $institution, $program, $assessment);

        $validated = $request->validate([
            'text' => ['required', 'string', 'max:1000'],
        ]);

        $nextOrder = ($assessment->questions()->max('sort_order') ?? 0) + 1;

        $question = $assessment->questions()->create([
            'text' => trim($validated['text']),
            'sort_order' => $nextOrder,
        ]);

        return response()->json([
            'data' => [
                'id' => (string) $question->id,
                'text' => $question->text,
            ],
        ], 201);
    }

    public function update(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment, AssessmentQuestion $question): JsonResponse
    {
        $this->authorizeEditable($request, $institution, $program, $assessment);
        abort_unless((int) $question->assessment_id === (int) $assessment->id, 404, 'Soal tidak ditemukan.');

        $validated = $request->validate([
            'text' => ['required', 'string', 'max:1000'],
        ]);

        $question->update(['text' => trim($validated['text'])]);

        return response()->json([
            'data' => [
                'id' => (string) $question->id,
                'text' => $question->text,
            ],
        ]);
    }

    public function destroy(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment, AssessmentQuestion $question): JsonResponse
    {
        $this->authorizeEditable($request, $institution, $program, $assessment);
        abort_unless((int) $question->assessment_id === (int) $assessment->id, 404, 'Soal tidak ditemukan.');

        $question->delete();

        return response()->json(['message' => 'Soal berhasil dihapus.']);
    }

    private function authorizeEditable(Request $request, Institution $institution, AcademicProgram $program, Assessment $assessment): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program tidak ditemukan.');
        abort_unless((int) $assessment->academic_program_id === (int) $program->id, 404, 'Asesmen tidak ditemukan.');

        if ($assessment->status !== 'draft') {
            abort(422, 'Kembalikan asesmen ke draf untuk mengubah soal.');
        }
    }
}