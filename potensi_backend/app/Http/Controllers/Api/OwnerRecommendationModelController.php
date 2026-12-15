<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QuestionBankTemplate;
use App\Models\RecommendationModel;
use App\Services\CosineSimilarityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class OwnerRecommendationModelController extends Controller
{
    public function __construct(private readonly CosineSimilarityService $cosine) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user->isOwner() || $user->isInstitutionAdmin(), 403, 'Akses ditolak.');

        $models = RecommendationModel::orderByDesc('active')
            ->orderBy('id')
            ->get()
            ->map(fn (RecommendationModel $m) => $this->formatModel($m));

        return response()->json(['data' => $models]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'code' => ['required', 'string', 'min:2', 'max:40', 'unique:recommendation_models,code'],
            'formula' => ['required', Rule::in(['weighted_cosine', 'standard_cosine'])],
            'minConfidenceGap' => ['nullable', 'integer', 'min:0', 'max:30'],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'code.unique' => 'Kode versi model sudah digunakan.',
        ]);

        $useWeights = $validated['formula'] === 'weighted_cosine';

        $model = RecommendationModel::create([
            'code' => trim($validated['code']),
            'name' => trim($validated['name']),
            'algorithm' => 'Cosine Similarity',
            'formula' => $validated['formula'],
            'use_weights' => $useWeights,
            'scale_min' => 1,
            'scale_max' => 5,
            'min_confidence_gap' => (int) ($validated['minConfidenceGap'] ?? 5),
            'description' => trim($validated['description'] ?? '') ?: null,
            'active' => false,
        ]);

        return response()->json(['data' => $this->formatModel($model)], 201);
    }

    public function update(Request $request, RecommendationModel $model): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'code' => [
                'required', 'string', 'min:2', 'max:40',
                Rule::unique('recommendation_models', 'code')->ignore($model->id),
            ],
            'formula' => ['required', Rule::in(['weighted_cosine', 'standard_cosine'])],
            'minConfidenceGap' => ['nullable', 'integer', 'min:0', 'max:30'],
            'description' => ['nullable', 'string', 'max:500'],
        ], [
            'code.unique' => 'Kode versi model sudah digunakan.',
        ]);

        $model->update([
            'code' => trim($validated['code']),
            'name' => trim($validated['name']),
            'formula' => $validated['formula'],
            'use_weights' => $validated['formula'] === 'weighted_cosine',
            'min_confidence_gap' => (int) ($validated['minConfidenceGap'] ?? $model->min_confidence_gap),
            'description' => trim($validated['description'] ?? '') ?: $model->description,
        ]);

        return response()->json(['data' => $this->formatModel($model)]);
    }

    public function setStatus(Request $request, RecommendationModel $model): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'active' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($model, $validated): void {
            if ($validated['active']) {
                RecommendationModel::where('id', '!=', $model->id)->update(['active' => false]);
            }
            $model->update(['active' => $validated['active']]);
        });

        $models = RecommendationModel::orderByDesc('active')
            ->orderBy('id')
            ->get()
            ->map(fn (RecommendationModel $m) => $this->formatModel($m));

        return response()->json([
            'data' => $this->formatModel($model->fresh()),
            'models' => $models,
        ]);
    }

    public function destroy(Request $request, RecommendationModel $model): JsonResponse
    {
        $this->authorizeOwner($request);

        if ($model->active) {
            return response()->json(['message' => 'Nonaktifkan model terlebih dahulu sebelum menghapus.'], 422);
        }

        if (RecommendationModel::count() <= 1) {
            return response()->json(['message' => 'Minimal harus tersedia 1 konfigurasi model.'], 422);
        }

        $model->delete();

        return response()->json(['message' => 'Konfigurasi model berhasil dihapus.']);
    }

    /**
     * Simulasi / Uji Cepat Cosine Similarity menggunakan template master & model aktif (atau modelId pilihan).
     */
    public function simulate(Request $request): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'templateId' => ['required', 'integer', 'exists:question_bank_templates,id'],
            'modelId' => ['nullable', 'integer', 'exists:recommendation_models,id'],
            'answers' => ['nullable', 'array'],
            'answers.*' => ['integer', 'min:1', 'max:5'],
            'presetCategory' => ['nullable', 'string', 'max:120'],
        ]);

        $template = QuestionBankTemplate::with('questions')->findOrFail($validated['templateId']);
        $model = isset($validated['modelId'])
            ? RecommendationModel::find($validated['modelId'])
            : $this->cosine->activeModel();

        $questions = $template->questions->map(fn ($q) => [
            'id' => $q->code,
            'category' => $q->category,
            'weight' => (float) $q->weight,
        ])->values()->all();

        $answers = $validated['answers'] ?? [];
        if (empty($answers)) {
            $preferred = trim((string) ($validated['presetCategory'] ?? ''));
            foreach ($questions as $idx => $q) {
                if ($preferred === '' || strcasecmp($preferred, 'neutral') === 0) {
                    $answers[$q['id']] = 3;
                } elseif (strcasecmp($q['category'], $preferred) === 0) {
                    $answers[$q['id']] = ($idx % 3 === 0) ? 5 : 4;
                } else {
                    $answers[$q['id']] = ($idx % 3 === 0) ? 1 : 2;
                }
            }
        }

        $result = $this->cosine->evaluate(
            $questions,
            $answers,
            is_array($template->tracks) ? $template->tracks : null,
            $model ? (bool) $model->use_weights : null,
            $model ? (int) $model->min_confidence_gap : null,
        );

        return response()->json([
            'data' => [
                'templateId' => (string) $template->id,
                'programName' => $template->program_name,
                'questionCount' => count($questions),
                'recommendation' => $result,
            ],
        ]);
    }

    private function authorizeOwner(Request $request): void
    {
        abort_unless($request->user()->isOwner(), 403, 'Hanya Platform Owner yang dapat mengelola master model.');
    }

    private function formatModel(RecommendationModel $m): array
    {
        return [
            'id' => (string) $m->id,
            'code' => $m->code,
            'name' => $m->name,
            'algorithm' => $m->algorithm,
            'formula' => $m->formula,
            'useWeights' => (bool) $m->use_weights,
            'scaleMin' => (int) $m->scale_min,
            'scaleMax' => (int) $m->scale_max,
            'minConfidenceGap' => (int) $m->min_confidence_gap,
            'description' => $m->description ?? '',
            'active' => (bool) $m->active,
            'updatedAt' => $m->updated_at?->toISOString(),
        ];
    }
}
