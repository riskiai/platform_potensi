<?php

namespace Database\Seeders;

use App\Models\AcademicProgram;
use App\Models\AcademicTrack;
use App\Models\Assessment;
use App\Models\Institution;
use App\Models\InstitutionQuestion;
use App\Models\QuestionBankTemplate;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Seed Data Master Machine Learning (Model Cosine Similarity & Template Bank Soal)
        $this->call([
            RecommendationModelSeeder::class,
            QuestionBankTemplateSeeder::class,
        ]);

        // 2. Seed Institusi Demo & Akun Role Dasar
        $demoInstitution = Institution::firstOrCreate(
            ['name' => 'Universitas Demo'],
            [
                'type' => 'external',
                'institution_type' => 'universitas',
                'email' => 'info@kampus.test',
                'phone' => '(021) 555 0101',
                'website' => 'https://kampus.test',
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
                'academic_program_id' => null,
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
                'academic_program_id' => null,
                'position' => 'Koordinator Akademik',
                'active' => true,
            ]
        );

        // 3. Seed Program Akademik, Track, Bank Soal Institusi (20 soal), & Asesmen Demo
        $program = AcademicProgram::firstOrCreate(
            [
                'institution_id' => $demoInstitution->id,
                'name' => 'Informatika',
            ],
            [
                'description' => 'Program studi Informatika dengan peminatan Data Science dan Networking.',
            ]
        );

        $trackDs = AcademicTrack::firstOrCreate(
            [
                'academic_program_id' => $program->id,
                'name' => 'Data Science',
            ],
            [
                'description' => 'Analisis data, statistik, machine learning, dan pengambilan keputusan berbasis data.',
            ]
        );

        $trackNet = AcademicTrack::firstOrCreate(
            [
                'academic_program_id' => $program->id,
                'name' => 'Networking',
            ],
            [
                'description' => 'Infrastruktur jaringan, administrasi sistem, keamanan siber, dan cloud computing.',
            ]
        );

        // Salin 20 soal contoh dari Master Template Informatika ke Bank Soal Universitas Demo
        $masterTemplate = QuestionBankTemplate::with('questions')
            ->where('program_name', 'Informatika')
            ->first();

        if ($masterTemplate) {
            foreach ($masterTemplate->questions as $idx => $tplQuestion) {
                $targetTrack = strcasecmp($tplQuestion->category, 'Data Science') === 0 ? $trackDs : $trackNet;
                InstitutionQuestion::updateOrCreate(
                    [
                        'academic_program_id' => $program->id,
                        'code' => $tplQuestion->code,
                    ],
                    [
                        'institution_id' => $demoInstitution->id,
                        'academic_track_id' => $targetTrack->id,
                        'text' => $tplQuestion->text,
                        'weight' => (float) $tplQuestion->weight,
                        'source' => 'template',
                        'sort_order' => $idx + 1,
                    ]
                );
            }
        }

        // Peserta Demo terhubung langsung ke Program Informatika
        User::updateOrCreate(
            ['email' => 'peserta@kampus.test'],
            [
                'name' => 'Peserta Demo',
                'password' => 'password',
                'role' => 'participant',
                'institution_id' => $demoInstitution->id,
                'academic_program_id' => $program->id,
                'active' => true,
            ]
        );

        // Asesmen Demo dipublikasikan dalam mode default (menggunakan seluruh 20 soal & peserta Informatika)
        Assessment::updateOrCreate(
            [
                'academic_program_id' => $program->id,
                'name' => 'Asesmen Peminatan Informatika',
            ],
            [
                'instructions' => 'Pilih tingkat ketertarikan Anda pada setiap pernyataan menggunakan skala 1 (Sangat Tidak Tertarik) hingga 5 (Sangat Tertarik).',
                'status' => 'published',
                'question_selection_mode' => 'default',
                'participant_selection_mode' => 'default',
            ]
        );
    }
}
