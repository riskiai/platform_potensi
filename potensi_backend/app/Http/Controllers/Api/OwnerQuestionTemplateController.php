<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QuestionBankTemplate;
use App\Models\TemplateQuestion;
use App\Services\CosineSimilarityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OwnerQuestionTemplateController extends Controller
{
    public function __construct(private readonly CosineSimilarityService $cosine) {}

    /**
     * Daftar master template bank soal (dapat dibaca Owner & Admin Institusi saat impor template).
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->isOwner() || $user->isInstitutionAdmin(), 403, 'Akses ditolak.');

        $templates = QuestionBankTemplate::with('questions')
            ->orderBy('id')
            ->get()
            ->map(fn (QuestionBankTemplate $tpl) => $this->formatTemplate($tpl));

        return response()->json(['data' => $templates]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'programName' => ['required', 'string', 'min:2', 'max:120'],
            'title' => ['nullable', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:500'],
            'tracks' => ['required', 'array', 'min:2'],
            'tracks.*.category' => ['required', 'string', 'min:1', 'max:120'],
            'tracks.*.profileName' => ['nullable', 'string', 'max:120'],
            'tracks.*.key' => ['nullable', 'string', 'max:60'],
        ]);

        $tracks = $this->normalizeTracks($validated['tracks']);
        $programName = trim($validated['programName']);

        $template = QuestionBankTemplate::create([
            'program_name' => $programName,
            'title' => trim($validated['title'] ?? '') ?: "Template Peminatan {$programName}",
            'description' => trim($validated['description'] ?? '') ?: "Template contoh bank soal {$programName}.",
            'tracks' => $tracks,
        ])->load('questions');

        return response()->json(['data' => $this->formatTemplate($template)], 201);
    }

    public function update(Request $request, QuestionBankTemplate $template): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'programName' => ['required', 'string', 'min:2', 'max:120'],
            'title' => ['nullable', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:500'],
            'tracks' => ['required', 'array', 'min:2'],
            'tracks.*.category' => ['required', 'string', 'min:1', 'max:120'],
            'tracks.*.profileName' => ['nullable', 'string', 'max:120'],
            'tracks.*.key' => ['nullable', 'string', 'max:60'],
        ]);

        $programName = trim($validated['programName']);
        $template->update([
            'program_name' => $programName,
            'title' => trim($validated['title'] ?? '') ?: "Template Peminatan {$programName}",
            'description' => trim($validated['description'] ?? '') ?: $template->description,
            'tracks' => $this->normalizeTracks($validated['tracks']),
        ]);

        return response()->json(['data' => $this->formatTemplate($template->load('questions'))]);
    }

    public function destroy(Request $request, QuestionBankTemplate $template): JsonResponse
    {
        $this->authorizeOwner($request);

        if (QuestionBankTemplate::count() <= 1) {
            return response()->json(['message' => 'Minimal harus tersedia 1 template master bank soal.'], 422);
        }

        $template->delete();

        return response()->json(['message' => 'Template berhasil dihapus.']);
    }

    public function storeQuestion(Request $request, QuestionBankTemplate $template): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'category' => ['required', 'string', 'max:120'],
            'text' => ['required', 'string', 'min:5', 'max:1000'],
            'weight' => ['required', 'numeric', 'min:0.5', 'max:3'],
        ]);

        $existingCodes = $template->questions()->pluck('code')->all();
        $code = $this->nextQuestionCode($existingCodes);
        $nextOrder = ((int) $template->questions()->max('sort_order')) + 1;

        $question = $template->questions()->create([
            'code' => $code,
            'category' => trim($validated['category']),
            'text' => trim($validated['text']),
            'weight' => round((float) $validated['weight'], 2),
            'sort_order' => $nextOrder,
        ]);

        return response()->json([
            'data' => $this->formatQuestion($question),
            'template' => $this->formatTemplate($template->load('questions')),
        ], 201);
    }

    public function updateQuestion(
        Request $request,
        QuestionBankTemplate $template,
        TemplateQuestion $question
    ): JsonResponse {
        $this->authorizeOwner($request);
        abort_unless((int) $question->template_id === (int) $template->id, 404, 'Soal template tidak ditemukan.');

        $validated = $request->validate([
            'category' => ['required', 'string', 'max:120'],
            'text' => ['required', 'string', 'min:5', 'max:1000'],
            'weight' => ['required', 'numeric', 'min:0.5', 'max:3'],
        ]);

        $question->update([
            'category' => trim($validated['category']),
            'text' => trim($validated['text']),
            'weight' => round((float) $validated['weight'], 2),
        ]);

        return response()->json([
            'data' => $this->formatQuestion($question),
            'template' => $this->formatTemplate($template->load('questions')),
        ]);
    }

    public function destroyQuestion(
        Request $request,
        QuestionBankTemplate $template,
        TemplateQuestion $question
    ): JsonResponse {
        $this->authorizeOwner($request);
        abort_unless((int) $question->template_id === (int) $template->id, 404, 'Soal template tidak ditemukan.');

        $question->delete();

        return response()->json([
            'message' => 'Soal template berhasil dihapus.',
            'template' => $this->formatTemplate($template->load('questions')),
        ]);
    }

    private function authorizeOwner(Request $request): void
    {
        abort_unless($request->user()->isOwner(), 403, 'Hanya Platform Owner yang dapat mengubah data master.');
    }

    private function normalizeTracks(array $tracks): array
    {
        $seen = [];
        $normalized = [];

        foreach ($tracks as $track) {
            $category = trim((string) ($track['category'] ?? ''));
            if ($category === '' || isset($seen[strtolower($category)])) {
                continue;
            }
            $seen[strtolower($category)] = true;
            $profileName = trim((string) ($track['profileName'] ?? '')) ?: $category;
            $key = trim((string) ($track['key'] ?? '')) ?: $this->cosine->toKey($category);

            $normalized[] = [
                'key' => $key,
                'category' => $category,
                'profileName' => $profileName,
            ];
        }

        return $normalized;
    }

    private function nextQuestionCode(array $codes): string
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

    private function formatTemplate(QuestionBankTemplate $template): array
    {
        $tracks = is_array($template->tracks) ? $template->tracks : [];
        $questions = $template->questions->map(fn (TemplateQuestion $q) => $this->formatQuestion($q))->values()->all();

        $targetProfiles = $this->cosine->buildTargetProfiles(
            array_map(fn (array $q) => [
                'id' => $q['code'],
                'category' => $q['category'],
                'weight' => $q['weight'],
            ], $questions),
            $tracks
        );

        return [
            'id' => (string) $template->id,
            'programName' => $template->program_name,
            'title' => $template->title,
            'description' => $template->description ?? '',
            'tracks' => $tracks,
            'questions' => $questions,
            'target_profiles' => $targetProfiles,
            'updatedAt' => $template->updated_at?->toISOString(),
        ];
    }

    private function formatQuestion(TemplateQuestion $q): array
    {
        return [
            'id' => (string) $q->id,
            'code' => $q->code,
            'category' => $q->category,
            'text' => $q->text,
            'weight' => (float) $q->weight,
            'sortOrder' => (int) $q->sort_order,
        ];
    }
}
