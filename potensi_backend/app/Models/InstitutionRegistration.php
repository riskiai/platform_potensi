<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InstitutionRegistration extends Model
{
    protected $fillable = [
        'registration_number',
        'institution_name',
        'institution_type',
        'institution_code',
        'institution_email',
        'institution_phone',
        'institution_website',
        'institution_address',
        'institution_city',
        'institution_province',
        'admin_full_name',
        'admin_position',
        'admin_email',
        'admin_phone',
        'status',
        'note',
        'timeline',
        'approved_institution_id',
    ];

    protected function casts(): array
    {
        return [
            'timeline' => 'array',
        ];
    }
}