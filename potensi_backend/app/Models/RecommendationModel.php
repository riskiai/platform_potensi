<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RecommendationModel extends Model
{
    protected $fillable = [
        'code',
        'name',
        'algorithm',
        'formula',
        'use_weights',
        'scale_min',
        'scale_max',
        'min_confidence_gap',
        'description',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'use_weights' => 'boolean',
            'scale_min' => 'integer',
            'scale_max' => 'integer',
            'min_confidence_gap' => 'integer',
            'active' => 'boolean',
        ];
    }
}
