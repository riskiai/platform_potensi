<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class AcademicProgram extends Model
{
    protected $fillable = [
        'institution_id',
        'name',
        'description',
        'active_model_id',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function tracks(): HasMany
    {
        return $this->hasMany(AcademicTrack::class);
    }

    public function questionBank(): HasMany
    {
        return $this->hasMany(InstitutionQuestion::class, 'academic_program_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }

    public function participants(): HasMany
    {
        return $this->hasMany(User::class, 'academic_program_id')
            ->where('role', 'participant');
    }

    public function assessments(): HasMany
    {
        return $this->hasMany(Assessment::class);
    }

    public function dataset(): HasOne
    {
        return $this->hasOne(ProgramDataset::class);
    }

    public function trainingRuns(): HasMany
    {
        return $this->hasMany(TrainingRun::class);
    }
}
