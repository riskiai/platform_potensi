<?php

namespace Database\Seeders;

use App\Models\RecommendationModel;
use Illuminate\Database\Seeder;

class RecommendationModelSeeder extends Seeder
{
    public function run(): void
    {
        RecommendationModel::updateOrCreate(
            ['code' => 'v1.0'],
            [
                'name' => 'Weighted Cosine Similarity',
                'algorithm' => 'Cosine Similarity',
                'formula' => 'weighted_cosine',
                'use_weights' => true,
                'scale_min' => 1,
                'scale_max' => 5,
                'min_confidence_gap' => 5,
                'description' => 'Menghitung kemiripan sudut vektor jawaban peserta (skala 1–5) terhadap vektor profil target tiap track peminatan dengan memperhitungkan bobot (weight) masing-masing pertanyaan.',
                'active' => true,
            ]
        );

        RecommendationModel::updateOrCreate(
            ['code' => 'v1.0-base'],
            [
                'name' => 'Cosine Similarity Standar',
                'algorithm' => 'Cosine Similarity',
                'formula' => 'standard_cosine',
                'use_weights' => false,
                'scale_min' => 1,
                'scale_max' => 5,
                'min_confidence_gap' => 5,
                'description' => 'Varian baseline Cosine Similarity tanpa pembobotan (seluruh pertanyaan dianggap memiliki bobot setara 1.0). Berguna sebagai pembanding konfigurasi default.',
                'active' => false,
            ]
        );
    }
}
