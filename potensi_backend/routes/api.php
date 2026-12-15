<?php

use App\Http\Controllers\Api\AcademicProgramController;
use App\Http\Controllers\Api\AcademicTrackController;
use App\Http\Controllers\Api\AssessmentController;
use App\Http\Controllers\Api\AssessmentQuestionController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\InstitutionQuestionController;
use App\Http\Controllers\Api\InstitutionRegistrationController;
use App\Http\Controllers\Api\InstitutionSettingsController;
use App\Http\Controllers\Api\ModelVersionController;
use App\Http\Controllers\Api\OwnerQuestionTemplateController;
use App\Http\Controllers\Api\OwnerRecommendationModelController;
use App\Http\Controllers\Api\ParticipantAssessmentController;
use App\Http\Controllers\Api\ParticipantController;
use App\Http\Controllers\Api\ProgramDatasetController;
use App\Http\Controllers\Api\TenantController;
use App\Http\Controllers\Api\TrainingController;
use Illuminate\Support\Facades\Route;

// Public endpoints
Route::get('/ping', fn () => response()->json([
    'status' => 'success',
    'message' => 'Backend POTENSI berjalan.',
    'php_version' => PHP_VERSION,
]));

Route::post('/login', [AuthController::class, 'login']);
Route::post('/change-password', [AuthController::class, 'changePassword'])->middleware('throttle:10,1');
Route::post('/institution-registrations', [InstitutionRegistrationController::class, 'submit']);
Route::post('/institution-registrations/status', [InstitutionRegistrationController::class, 'checkStatus']);

// Protected endpoints (Bearer Token Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    // Auth & Profil
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Owner & Tenant Management
    Route::get('/tenants', [TenantController::class, 'index']);
    Route::post('/tenants', [TenantController::class, 'store']);
    Route::put('/tenants/{tenant}', [TenantController::class, 'update']);
    Route::patch('/tenants/{tenant}/status', [TenantController::class, 'updateStatus']);
    Route::post('/tenants/{tenant}/admins', [TenantController::class, 'storeAdmin']);

    // Institution Approval Queue (Platform Owner)
    Route::get('/institution-requests', [InstitutionRegistrationController::class, 'index']);
    Route::post('/institution-requests/{registrationNumber}/review', [InstitutionRegistrationController::class, 'review']);

    // Data Machine Learning Master (Platform Owner; read template/models juga terbuka untuk Admin Institusi)
    Route::get('/question-templates', [OwnerQuestionTemplateController::class, 'index']);
    Route::post('/owner/question-templates', [OwnerQuestionTemplateController::class, 'store']);
    Route::put('/owner/question-templates/{template}', [OwnerQuestionTemplateController::class, 'update']);
    Route::delete('/owner/question-templates/{template}', [OwnerQuestionTemplateController::class, 'destroy']);
    Route::post('/owner/question-templates/{template}/questions', [OwnerQuestionTemplateController::class, 'storeQuestion']);
    Route::put('/owner/question-templates/{template}/questions/{question}', [OwnerQuestionTemplateController::class, 'updateQuestion']);
    Route::delete('/owner/question-templates/{template}/questions/{question}', [OwnerQuestionTemplateController::class, 'destroyQuestion']);

    Route::get('/owner/models', [OwnerRecommendationModelController::class, 'index']);
    Route::post('/owner/models', [OwnerRecommendationModelController::class, 'store']);
    Route::put('/owner/models/{model}', [OwnerRecommendationModelController::class, 'update']);
    Route::patch('/owner/models/{model}/status', [OwnerRecommendationModelController::class, 'setStatus']);
    Route::delete('/owner/models/{model}', [OwnerRecommendationModelController::class, 'destroy']);
    Route::post('/owner/models/simulate', [OwnerRecommendationModelController::class, 'simulate']);

    // Institution Settings
    Route::get('/institutions/{institution}/settings', [InstitutionSettingsController::class, 'show']);
    Route::put('/institutions/{institution}/settings', [InstitutionSettingsController::class, 'update']);

    // Academic Programs
    Route::get('/institutions/{institution}/programs', [AcademicProgramController::class, 'index']);
    Route::post('/institutions/{institution}/programs', [AcademicProgramController::class, 'store']);
    Route::put('/institutions/{institution}/programs/{program}', [AcademicProgramController::class, 'update']);
    Route::delete('/institutions/{institution}/programs/{program}', [AcademicProgramController::class, 'destroy']);

    // Academic Tracks
    Route::get('/institutions/{institution}/programs/{program}/tracks', [AcademicTrackController::class, 'index']);
    Route::post('/institutions/{institution}/programs/{program}/tracks', [AcademicTrackController::class, 'store']);
    Route::put('/institutions/{institution}/programs/{program}/tracks/{track}', [AcademicTrackController::class, 'update']);
    Route::delete('/institutions/{institution}/programs/{program}/tracks/{track}', [AcademicTrackController::class, 'destroy']);

    // Bank Soal Institusi (per Program & Track Akademik)
    Route::get('/institutions/{institution}/programs/{program}/question-bank', [InstitutionQuestionController::class, 'index']);
    Route::post('/institutions/{institution}/programs/{program}/question-bank', [InstitutionQuestionController::class, 'store']);
    Route::put('/institutions/{institution}/programs/{program}/question-bank/{question}', [InstitutionQuestionController::class, 'update']);
    Route::delete('/institutions/{institution}/programs/{program}/question-bank/{question}', [InstitutionQuestionController::class, 'destroy']);
    Route::delete('/institutions/{institution}/programs/{program}/question-bank', [InstitutionQuestionController::class, 'reset']);
    Route::post('/institutions/{institution}/programs/{program}/question-bank/import-template', [InstitutionQuestionController::class, 'importTemplate']);

    // Assessments & Legacy Questions
    Route::get('/institutions/{institution}/assessments/published', [AssessmentController::class, 'listPublished']);
    Route::get('/institutions/{institution}/programs/{program}/assessments', [AssessmentController::class, 'index']);
    Route::post('/institutions/{institution}/programs/{program}/assessments', [AssessmentController::class, 'store']);
    Route::put('/institutions/{institution}/programs/{program}/assessments/{assessment}', [AssessmentController::class, 'update']);
    Route::patch('/institutions/{institution}/programs/{program}/assessments/{assessment}/status', [AssessmentController::class, 'setStatus']);
    Route::delete('/institutions/{institution}/programs/{program}/assessments/{assessment}', [AssessmentController::class, 'destroy']);

    Route::post('/institutions/{institution}/programs/{program}/assessments/{assessment}/questions', [AssessmentQuestionController::class, 'store']);
    Route::put('/institutions/{institution}/programs/{program}/assessments/{assessment}/questions/{question}', [AssessmentQuestionController::class, 'update']);
    Route::delete('/institutions/{institution}/programs/{program}/assessments/{assessment}/questions/{question}', [AssessmentQuestionController::class, 'destroy']);

    // Dataset, Training & Model Versioning (legacy endpoints preserved)
    Route::get('/institutions/{institution}/programs/{program}/dataset', [ProgramDatasetController::class, 'show']);
    Route::post('/institutions/{institution}/programs/{program}/dataset', [ProgramDatasetController::class, 'store']);
    Route::delete('/institutions/{institution}/programs/{program}/dataset', [ProgramDatasetController::class, 'destroy']);

    Route::get('/institutions/{institution}/programs/{program}/training', [TrainingController::class, 'index']);
    Route::post('/institutions/{institution}/programs/{program}/training', [TrainingController::class, 'store']);

    Route::get('/institutions/{institution}/programs/{program}/models', [ModelVersionController::class, 'index']);
    Route::put('/institutions/{institution}/programs/{program}/models/active', [ModelVersionController::class, 'setActive']);

    // Participants Management (Institution Admin)
    Route::get('/institutions/{institution}/participants', [ParticipantController::class, 'index']);
    Route::post('/institutions/{institution}/participants', [ParticipantController::class, 'store']);
    Route::put('/institutions/{institution}/participants/{participant}', [ParticipantController::class, 'update']);
    Route::patch('/institutions/{institution}/participants/{participant}/status', [ParticipantController::class, 'setActive']);
    Route::get('/institutions/{institution}/participants/{participant}/recommendations', [ParticipantController::class, 'recommendations']);

    // Participant Assessment Attempts, Results & History
    Route::get('/institutions/{institution}/attempts/history', [ParticipantAssessmentController::class, 'history']);
    Route::get('/institutions/{institution}/assessments/{assessment}/attempt', [ParticipantAssessmentController::class, 'show']);
    Route::put('/institutions/{institution}/assessments/{assessment}/attempt/answers', [ParticipantAssessmentController::class, 'saveAnswer']);
    Route::post('/institutions/{institution}/assessments/{assessment}/attempt/submit', [ParticipantAssessmentController::class, 'submit']);
    Route::get('/institutions/{institution}/assessments/{assessment}/result', [ParticipantAssessmentController::class, 'result']);
});
