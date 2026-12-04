<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgramDataset extends Model
{
    protected $fillable = [
        'academic_program_id',
        'file_name',
        'rows',
        'saved_at',
    ];

    protected function casts(): array
    {
        return [
            'rows' => 'array',
            'saved_at' => 'datetime',
        ];
    }

    public function program(): BelongsTo
    {
        return $this->belongsTo(AcademicProgram::class, 'academic_program_id');
    }
}