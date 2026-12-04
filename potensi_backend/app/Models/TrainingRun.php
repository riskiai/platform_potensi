<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrainingRun extends Model
{
    protected $fillable = [
        'academic_program_id',
        'dataset_reference',
        'tree_count',
        'evaluation_percent',
        'status',
        'progress',
        'metrics',
        'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'tree_count' => 'integer',
            'evaluation_percent' => 'integer',
            'progress' => 'integer',
            'metrics' => 'array',
            'submitted_at' => 'datetime',
        ];
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(AcademicProgram::class, 'academic_program_id');
    }
}