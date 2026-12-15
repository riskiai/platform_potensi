<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;

class Assessment extends Model
{
    protected $fillable = [
        'academic_program_id',
        'name',
        'instructions',
        'status',
        'question_selection_mode',
        'participant_selection_mode',
    ];

    public function program(): BelongsTo
    {
        return $this->belongsTo(AcademicProgram::class, 'academic_program_id');
    }

    /** Legacy direct assessment questions (kept for backward compatibility). */
    public function questions(): HasMany
    {
        return $this->hasMany(AssessmentQuestion::class)->orderBy('sort_order')->orderBy('id');
    }

    public function assignedQuestions(): BelongsToMany
    {
        return $this->belongsToMany(
            InstitutionQuestion::class,
            'assessment_question_assignments',
            'assessment_id',
            'institution_question_id'
        )
            ->withPivot('sort_order')
            ->withTimestamps()
            ->orderBy('assessment_question_assignments.sort_order')
            ->orderBy('institution_questions.sort_order')
            ->orderBy('institution_questions.id');
    }

    public function assignedParticipants(): BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            'assessment_participant_assignments',
            'assessment_id',
            'participant_id'
        )->withTimestamps();
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(AssessmentAttempt::class);
    }

    /**
     * Resolve effective bank soal questions for this assessment:
     * - mode 'custom': use assignedQuestions pivot
     * - mode 'default': use all institution_questions belonging to academic_program_id
     */
    public function resolveEffectiveBankQuestions(): Collection
    {
        if ($this->question_selection_mode === 'custom') {
            return $this->assignedQuestions()->with('track')->get();
        }

        return InstitutionQuestion::with('track')
            ->where('academic_program_id', $this->academic_program_id)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    /**
     * Check whether a given participant is eligible for this assessment.
     */
    public function isAssignedToParticipant(User $participant): bool
    {
        if ($this->participant_selection_mode === 'custom') {
            return $this->assignedParticipants()
                ->where('users.id', $participant->id)
                ->exists();
        }

        // Default mode: match participant's academic_program_id (or allow if participant has no program assigned yet)
        if ($participant->academic_program_id !== null) {
            return (int) $participant->academic_program_id === (int) $this->academic_program_id;
        }

        return true;
    }
}
