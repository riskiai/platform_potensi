<?php

namespace Database\Seeders;

use App\Models\Institution;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $demoInstitution = Institution::firstOrCreate(
            ['name' => 'Universitas Demo'],
            [
                'type' => 'external',
                'institution_type' => 'universitas',
                'email' => 'info@kampus.test',
                'phone' => '(021) 555 0101',
                'status' => 'active',
            ]
        );

        User::updateOrCreate(
            ['email' => 'owner@potensi.test'],
            [
                'name' => 'Platform Owner',
                'password' => 'password',
                'role' => 'owner',
                'institution_id' => null,
                'active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'admin@kampus.test'],
            [
                'name' => 'Admin Institusi',
                'password' => 'password',
                'role' => 'admin_external',
                'institution_id' => $demoInstitution->id,
                'position' => 'Koordinator Akademik',
                'active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'peserta@kampus.test'],
            [
                'name' => 'Peserta Demo',
                'password' => 'password',
                'role' => 'participant',
                'institution_id' => $demoInstitution->id,
                'active' => true,
            ]
        );
    }
}