<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Master Template Bank Soal (Role Owner)
        Schema::create('question_bank_templates', function (Blueprint $table) {
            $table->id();
            $table->string('program_name', 120);
            $table->string('title', 160);
            $table->text('description')->nullable();
            $table->json('tracks'); // [{ key, category, profileName }]
            $table->timestamps();
        });

        // 2. Butir Pertanyaan di Dalam Template Master (Role Owner)
        Schema::create('template_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')
                ->constrained('question_bank_templates')
                ->cascadeOnDelete();
            $table->string('code', 20);
            $table->string('category', 120);
            $table->text('text');
            $table->decimal('weight', 4, 2)->default(1.00);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['template_id', 'code'], 'tpl_questions_template_code_unique');
        });

        // 3. Master Konfigurasi Algoritma Rekomendasi (Cosine Similarity)
        Schema::create('recommendation_models', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 120);
            $table->string('algorithm', 80)->default('Cosine Similarity');
            $table->string('formula', 40)->default('weighted_cosine'); // weighted_cosine | standard_cosine
            $table->boolean('use_weights')->default(true);
            $table->unsignedTinyInteger('scale_min')->default(1);
            $table->unsignedTinyInteger('scale_max')->default(5);
            $table->unsignedTinyInteger('min_confidence_gap')->default(5);
            $table->text('description')->nullable();
            $table->boolean('active')->default(false);
            $table->timestamps();
        });

        // 4. Bank Soal Institusi per Program & Track Akademik (Role Admin)
        Schema::create('institution_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('institution_id')
                ->constrained('institutions')
                ->cascadeOnDelete();
            $table->foreignId('academic_program_id')
                ->constrained('academic_programs')
                ->cascadeOnDelete();
            $table->foreignId('academic_track_id')
                ->constrained('academic_tracks')
                ->cascadeOnDelete();
            $table->string('code', 20);
            $table->text('text');
            $table->decimal('weight', 4, 2)->default(1.00);
            $table->string('source', 20)->default('custom'); // custom | template
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['academic_program_id', 'code'], 'inst_questions_program_code_unique');
            $table->index(['institution_id', 'academic_program_id'], 'inst_questions_inst_prog_idx');
        });

        // 5. Tambahkan relasi Program Akademik pada Peserta (tabel users)
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('academic_program_id')
                ->nullable()
                ->after('institution_id')
                ->constrained('academic_programs')
                ->nullOnDelete();
        });

        // 6. Tambahkan mode seleksi Bank Soal & Peserta pada tabel assessments
        Schema::table('assessments', function (Blueprint $table) {
            $table->string('question_selection_mode', 20)->default('default')->after('status'); // default | custom
            $table->string('participant_selection_mode', 20)->default('default')->after('question_selection_mode'); // default | custom
        });

        // 7. Pivot: Soal Terpilih untuk Asesmen (saat question_selection_mode = 'custom')
        Schema::create('assessment_question_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')
                ->constrained('assessments')
                ->cascadeOnDelete();
            $table->foreignId('institution_question_id')
                ->constrained('institution_questions')
                ->cascadeOnDelete();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(
                ['assessment_id', 'institution_question_id'],
                'asmt_question_assign_unique'
            );
        });

        // 8. Pivot: Peserta Terpilih untuk Asesmen (saat participant_selection_mode = 'custom')
        Schema::create('assessment_participant_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')
                ->constrained('assessments')
                ->cascadeOnDelete();
            $table->foreignId('participant_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->timestamps();

            $table->unique(
                ['assessment_id', 'participant_id'],
                'asmt_participant_assign_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessment_participant_assignments');
        Schema::dropIfExists('assessment_question_assignments');

        Schema::table('assessments', function (Blueprint $table) {
            $table->dropColumn(['question_selection_mode', 'participant_selection_mode']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['academic_program_id']);
            $table->dropColumn('academic_program_id');
        });

        Schema::dropIfExists('institution_questions');
        Schema::dropIfExists('recommendation_models');
        Schema::dropIfExists('template_questions');
        Schema::dropIfExists('question_bank_templates');
    }
};
