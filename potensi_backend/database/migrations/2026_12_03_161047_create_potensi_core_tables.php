<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Institusi / Tenant
        Schema::create('institutions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type', 30)->default('external'); // internal | external
            $table->string('institution_type', 50)->nullable(); // universitas, institut, dll.
            $table->string('code', 50)->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('website')->nullable();
            $table->text('address')->nullable();
            $table->string('city', 100)->nullable();
            $table->string('province', 100)->nullable();
            $table->string('status', 20)->default('active'); // active | inactive
            $table->timestamps();
        });

        // 2. Ubah tabel users bawaan Laravel agar mendukung multi-tenant & role
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('institution_id')
                ->nullable()
                ->after('id')
                ->constrained('institutions')
                ->nullOnDelete();
            $table->string('role', 30)->default('participant')->after('password'); // owner | admin | admin_external | participant
            $table->string('position', 100)->nullable()->after('role');
            $table->string('phone', 30)->nullable()->after('position');
            $table->boolean('active')->default(true)->after('phone');
        });

        // 3. Pengajuan Registrasi Institusi Publik
        Schema::create('institution_registrations', function (Blueprint $table) {
            $table->id();
            $table->string('registration_number', 64)->unique();
            $table->string('institution_name');
            $table->string('institution_type', 50);
            $table->string('institution_code', 50)->nullable();
            $table->string('institution_email');
            $table->string('institution_phone', 30);
            $table->string('institution_website')->nullable();
            $table->text('institution_address');
            $table->string('institution_city', 100);
            $table->string('institution_province', 100);
            $table->string('admin_full_name');
            $table->string('admin_position', 100);
            $table->string('admin_email');
            $table->string('admin_phone', 30);
            $table->string('status', 20)->default('pending'); // pending | in_review | approved | rejected
            $table->text('note')->nullable();
            $table->json('timeline');
            $table->foreignId('approved_institution_id')->nullable()->constrained('institutions')->nullOnDelete();
            $table->timestamps();
        });

        // 4. Program Akademik
        Schema::create('academic_programs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('description', 500)->default('');
            $table->unsignedBigInteger('active_model_id')->nullable();
            $table->timestamps();

            $table->unique(['institution_id', 'name']);
        });

        // 5. Track / Peminatan Akademik
        Schema::create('academic_tracks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_program_id')->constrained('academic_programs')->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('description', 500)->default('');
            $table->timestamps();

            $table->unique(['academic_program_id', 'name']);
        });

        // 6. Definisi Asesmen
        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_program_id')->constrained('academic_programs')->cascadeOnDelete();
            $table->string('name', 120);
            $table->text('instructions')->nullable();
            $table->string('status', 20)->default('draft'); // draft | published
            $table->timestamps();

            $table->unique(['academic_program_id', 'name']);
        });

        // 7. Butir Pertanyaan Asesmen
        Schema::create('assessment_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')->constrained('assessments')->cascadeOnDelete();
            $table->string('text', 1000);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // 8. Dataset Pelatihan CSV per Program
        Schema::create('program_datasets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_program_id')->unique()->constrained('academic_programs')->cascadeOnDelete();
            $table->string('file_name');
            $table->json('rows'); // [{ scores: [1..5 x 5], label: "..." }]
            $table->timestamp('saved_at')->useCurrent();
            $table->timestamps();
        });

        // 9. Riwayat Training & Versi Model
        Schema::create('training_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_program_id')->constrained('academic_programs')->cascadeOnDelete();
            $table->string('dataset_reference', 120);
            $table->unsignedSmallInteger('tree_count');
            $table->unsignedTinyInteger('evaluation_percent');
            $table->string('status', 20)->default('completed'); // pending | in_progress | completed
            $table->unsignedTinyInteger('progress')->default(100);
            $table->json('metrics')->nullable();
            $table->timestamp('submitted_at')->useCurrent();
            $table->timestamps();
        });

        // 10. Pengerjaan Asesmen oleh Peserta
        Schema::create('assessment_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')->constrained('institutions')->cascadeOnDelete();
            $table->foreignId('assessment_id')->constrained('assessments')->cascadeOnDelete();
            $table->foreignId('participant_id')->constrained('users')->cascadeOnDelete();
            $table->string('assessment_name');
            $table->json('answers')->nullable();
            $table->json('recommendation')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamps();

            $table->unique(['assessment_id', 'participant_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessment_attempts');
        Schema::dropIfExists('training_runs');
        Schema::dropIfExists('program_datasets');
        Schema::dropIfExists('assessment_questions');
        Schema::dropIfExists('assessments');
        Schema::dropIfExists('academic_tracks');
        Schema::dropIfExists('academic_programs');
        Schema::dropIfExists('institution_registrations');

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['institution_id']);
            $table->dropColumn(['institution_id', 'role', 'position', 'phone', 'active']);
        });

        Schema::dropIfExists('institutions');
    }
};