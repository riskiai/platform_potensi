<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AcademicProgram;
use App\Models\AcademicTrack;
use App\Models\Institution;
use App\Models\InstitutionQuestion;
use App\Models\QuestionBankTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class InstitutionQuestionController extends Controller
{
    public function index(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $query = InstitutionQuestion::with('track')
            ->where('institution_id', $institution->id)
            ->where('academic_program_id', $program->id)
            ->orderBy('sort_order')
            ->orderBy('id');

        if ($request->filled('trackId')) {
            $query->where('academic_track_id', (int) $request->input('trackId'));
        }

        if ($request->filled('search')) {
            $term = '%'.strtolower(trim((string) $request->input('search'))).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->whereRaw('LOWER(code) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(text) LIKE ?', [$term]);
            });
        }

        $items = $query->get()->map(fn (InstitutionQuestion $q) => $this->formatQuestion($q));

        return response()->json(['data' => $items]);
    }

    public function store(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'trackId' => ['required', 'integer'],
            'text' => ['required', 'string', 'min:5', 'max:1000'],
            'weight' => ['required', 'numeric', 'min:0.5', 'max:3'],
        ]);

        $track = AcademicTrack::where('id', (int) $validated['trackId'])
            ->where('academic_program_id', $program->id)
            ->first();

        if (! $track) {
            return response()->json(['message' => 'Track akademik tidak ditemukan pada program ini.'], 422);
        }

        $existingCodes = InstitutionQuestion::where('academic_program_id', $program->id)->pluck('code')->all();
        $code = $this->nextCode($existingCodes);
        $nextOrder = ((int) InstitutionQuestion::where('academic_program_id', $program->id)->max('sort_order')) + 1;

        $question = InstitutionQuestion::create([
            'institution_id' => $institution->id,
            'academic_program_id' => $program->id,
            'academic_track_id' => $track->id,
            'code' => $code,
            'text' => trim($validated['text']),
            'weight' => round((float) $validated['weight'], 2),
            'source' => 'custom',
            'sort_order' => $nextOrder,
        ])->load('track');

        return response()->json(['data' => $this->formatQuestion($question)], 201);
    }

    public function update(
        Request $request,
        Institution $institution,
        AcademicProgram $program,
        InstitutionQuestion $question
    ): JsonResponse {
        $this->authorizeQuestion($request, $institution, $program, $question);

        $validated = $request->validate([
            'trackId' => ['required', 'integer'],
            'text' => ['required', 'string', 'min:5', 'max:1000'],
            'weight' => ['required', 'numeric', 'min:0.5', 'max:3'],
        ]);

        $track = AcademicTrack::where('id', (int) $validated['trackId'])
            ->where('academic_program_id', $program->id)
            ->first();

        if (! $track) {
            return response()->json(['message' => 'Track akademik tidak ditemukan pada program ini.'], 422);
        }

        $question->update([
            'academic_track_id' => $track->id,
            'text' => trim($validated['text']),
            'weight' => round((float) $validated['weight'], 2),
        ]);

        return response()->json(['data' => $this->formatQuestion($question->load('track'))]);
    }

    public function destroy(
        Request $request,
        Institution $institution,
        AcademicProgram $program,
        InstitutionQuestion $question
    ): JsonResponse {
        $this->authorizeQuestion($request, $institution, $program, $question);

        $question->delete();

        return response()->json(['message' => 'Soal berhasil dihapus.']);
    }

    /**
     * Reset / kosongkan seluruh Bank Soal milik program ini.
     */
    public function reset(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $deleted = InstitutionQuestion::where('institution_id', $institution->id)
            ->where('academic_program_id', $program->id)
            ->delete();

        return response()->json([
            'message' => 'Seluruh soal pada program ini telah dikosongkan.',
            'deletedCount' => $deleted,
        ]);
    }

    /**
     * Impor soal dari Template Master Role Owner ke Bank Soal program ini dengan pemetaan kategori → track.
     */
    public function importTemplate(Request $request, Institution $institution, AcademicProgram $program): JsonResponse
    {
        $this->authorizeProgram($request, $institution, $program);

        $validated = $request->validate([
            'templateId' => ['required', 'integer', 'exists:question_bank_templates,id'],
            'mapping' => ['required', 'array', 'min:1'],
            'mapping.*' => ['nullable', 'integer'],
            'mode' => ['nullable', Rule::in(['append', 'replace'])],
        ]);

        $template = QuestionBankTemplate::with('questions')->findOrFail((int) $validated['templateId']);
        $mode = $validated['mode'] ?? 'append';

        $validTracks = AcademicTrack::where('academic_program_id', $program->id)
            ->get()
            ->keyBy('id');

        $mapping = [];
        foreach ($validated['mapping'] as $category => $trackId) {
            if ($trackId !== null && $validTracks->has((int) $trackId)) {
                $mapping[strtolower(trim((string) $category))] = (int) $trackId;
            }
        }

        $incoming = $template->questions->filter(function ($q) use ($mapping): bool {
            $key = strtolower(trim((string) $q->category));

            return isset($mapping[$key]);
        })->values();

        if ($incoming->isEmpty()) {
            return response()->json([
                'message' => 'Pilih minimal satu pemetaan kategori ke track akademik yang valid.',
            ], 422);
        }

        $createdCount = 0;

        DB::transaction(function () use ($institution, $program, $incoming, $mapping, $mode, &$createdCount): void {
            if ($mode === 'replace') {
                InstitutionQuestion::where('institution_id', $institution->id)
                    ->where('academic_program_id', $program->id)
                    ->delete();
            }

            $existingCodes = InstitutionQuestion::where('academic_program_id', $program->id)
                ->pluck('code')
                ->all();
            $sortOrder = (int) InstitutionQuestion::where('academic_program_id', $program->id)->max('sort_order');

            foreach ($incoming as $tplQuestion) {
                $code = $this->nextCode($existingCodes);
                $existingCodes[] = $code;
                $sortOrder++;

                $trackId = $mapping[strtolower(trim((string) $tplQuestion->category))];

                InstitutionQuestion::create([
                    'institution_id' => $institution->id,
                    'academic_program_id' => $program->id,
                    'academic_track_id' => $trackId,
                    'code' => $code,
                    'text' => $tplQuestion->text,
                    'weight' => (float) $tplQuestion->weight,
                    'source' => 'template',
                    'sort_order' => $sortOrder,
                ]);
                $createdCount++;
            }
        });

        $items = InstitutionQuestion::with('track')
            ->where('institution_id', $institution->id)
            ->where('academic_program_id', $program->id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (InstitutionQuestion $q) => $this->formatQuestion($q));

        return response()->json([
            'message' => "{$createdCount} soal dari template berhasil diimpor.",
            'importedCount' => $createdCount,
            'data' => $items,
        ], 201);
    }

    private function authorizeProgram(Request $request, Institution $institution, AcademicProgram $program): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
        abort_unless((int) $program->institution_id === (int) $institution->id, 404, 'Program akademik tidak ditemukan.');
    }

    private function authorizeQuestion(
        Request $request,
        Institution $institution,
        AcademicProgram $program,
        InstitutionQuestion $question
    ): void {
        $this->authorizeProgram($request, $institution, $program);
        abort_unless(
            (int) $question->institution_id === (int) $institution->id
            && (int) $question->academic_program_id === (int) $program->id,
            404,
            'Soal tidak ditemukan.'
        );
    }

    private function nextCode(array $codes): string
    {
        $max = 0;
        foreach ($codes as $code) {
            if (preg_match('/^q(\d+)$/i', trim((string) $code), $m)) {
                $num = (int) $m[1];
                if ($num > $max) {
                    $max = $num;
                }
            }
        }

        return 'q'.($max + 1);
    }

    private function formatQuestion(InstitutionQuestion $q): array
    {
        return [
            'id' => (string) $q->id,
            'code' => $q->code,
            'programId' => (string) $q->academic_program_id,
            'trackId' => (string) $q->academic_track_id,
            'trackName' => $q->track?->name ?? '',
            'text' => $q->text,
            'weight' => (float) $q->weight,
            'source' => $q->source,
            'sortOrder' => (int) $q->sort_order,
            'updatedAt' => $q->updated_at?->toISOString(),
        ];
    }
}
