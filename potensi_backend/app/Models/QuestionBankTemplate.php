<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class QuestionBankTemplate extends Model
{
    protected $fillable = [
        'program_name',
        'title',
        'description',
        'tracks',
    ];

    protected function casts(): array
    {
        return [
            'tracks' => 'array',
        ];
    }

    public function questions(): HasMany
    {
        return $this->hasMany(TemplateQuestion::class, 'template_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
