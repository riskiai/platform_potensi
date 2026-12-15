<?php

namespace Database\Seeders;

use App\Models\QuestionBankTemplate;
use App\Models\TemplateQuestion;
use Illuminate\Database\Seeder;

class QuestionBankTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $template = QuestionBankTemplate::updateOrCreate(
            ['program_name' => 'Informatika'],
            [
                'title' => 'Template Peminatan Informatika',
                'description' => 'Contoh data master bank soal peminatan Informatika (Data Science & Networking) dengan skala Likert 1–5 dan pembobotan untuk Cosine Similarity.',
                'tracks' => [
                    ['key' => 'data_science', 'category' => 'Data Science', 'profileName' => 'Data Science'],
                    ['key' => 'networking', 'category' => 'Networking', 'profileName' => 'Networking Specialist'],
                ],
            ]
        );

        $questions = [
            ['code' => 'q1', 'category' => 'Data Science', 'weight' => 1.4, 'text' => 'Seberapa tertarik Anda untuk mencari pola, tren, atau wawasan tersembunyi dari sekumpulan tabel dan angka?'],
            ['code' => 'q2', 'category' => 'Data Science', 'weight' => 1.5, 'text' => 'Seberapa tertarik Anda mendalami materi yang berhubungan dengan statistik, probabilitas, dan kalkulus?'],
            ['code' => 'q3', 'category' => 'Data Science', 'weight' => 1.4, 'text' => 'Seberapa tertarik Anda mempelajari cara melatih komputer agar bisa membuat prediksi otomatis berdasarkan data historis?'],
            ['code' => 'q4', 'category' => 'Data Science', 'weight' => 1.3, 'text' => 'Seberapa tertarik Anda mempelajari cara menyimpan, mengueri (SQL), dan mengolah data dalam jumlah sangat besar (Big Data)?'],
            ['code' => 'q5', 'category' => 'Data Science', 'weight' => 1.1, 'text' => 'Seberapa tertarik Anda menyajikan data kompleks menjadi grafik, chart, dan dashboard yang menarik serta mudah dipahami?'],
            ['code' => 'q6', 'category' => 'Data Science', 'weight' => 1.2, 'text' => 'Seberapa tertarik Anda menguji suatu dugaan atau asumsi secara ilmiah menggunakan data sebelum mengambil keputusan?'],
            ['code' => 'q7', 'category' => 'Data Science', 'weight' => 1.2, 'text' => 'Seberapa tertarik Anda menulis kode program untuk memproses data (misal: Python/R) dibandingkan mengonfigurasi perangkat keras?'],
            ['code' => 'q8', 'category' => 'Data Science', 'weight' => 1.1, 'text' => 'Seberapa tertarik Anda memahami bagaimana AI dapat memproses bahasa manusia, menganalisis sentimen teks, atau merespons percakapan?'],
            ['code' => 'q9', 'category' => 'Data Science', 'weight' => 1.0, 'text' => 'Seberapa tertarik Anda merapikan dan membersihkan data yang berantakan agar siap dianalisis?'],
            ['code' => 'q10', 'category' => 'Data Science', 'weight' => 1.1, 'text' => 'Seberapa tertarik Anda memahami bagaimana data hasil olahan dapat membantu perusahaan dalam mengambil keputusan bisnis?'],
            ['code' => 'q11', 'category' => 'Networking', 'weight' => 1.4, 'text' => 'Seberapa tertarik Anda mempelajari cara menghubungkan antar perangkat komputer agar bisa saling berkomunikasi?'],
            ['code' => 'q12', 'category' => 'Networking', 'weight' => 1.5, 'text' => 'Seberapa tertarik Anda memahami cara kerja pengalamatan IP (IP Address), Subnetting, dan protokol data (TCP/IP, DNS)?'],
            ['code' => 'q13', 'category' => 'Networking', 'weight' => 1.4, 'text' => 'Seberapa tertarik Anda mendesain sistem pertahanan jaringan dari ancaman peretasan dan serangan siber (Firewall)?'],
            ['code' => 'q14', 'category' => 'Networking', 'weight' => 1.3, 'text' => 'Seberapa tertarik Anda dengan kegiatan praktis seperti merakit hardware, crimping kabel LAN, dan memasang perangkat server?'],
            ['code' => 'q15', 'category' => 'Networking', 'weight' => 1.4, 'text' => 'Seberapa tertarik Anda mengonfigurasi perangkat keras jaringan seperti Router, Switch, dan Access Point?'],
            ['code' => 'q16', 'category' => 'Networking', 'weight' => 1.2, 'text' => 'Seberapa tertarik Anda mengelola server berbasis Linux menggunakan perintah teks (Command Line Interface / CLI)?'],
            ['code' => 'q17', 'category' => 'Networking', 'weight' => 1.2, 'text' => 'Seberapa tertarik Anda melacak dan memecahkan masalah saat koneksi jaringan atau server sedang terputus (troubleshooting)?'],
            ['code' => 'q18', 'category' => 'Networking', 'weight' => 1.1, 'text' => 'Seberapa tertarik Anda mempelajari teknologi Cloud Computing (AWS/Azure) dan server virtual (Virtual Machine / Docker)?'],
            ['code' => 'q19', 'category' => 'Networking', 'weight' => 1.0, 'text' => 'Seberapa tertarik Anda memantau aliran lalu lintas data dan penggunaan bandwidth jaringan secara real-time?'],
            ['code' => 'q20', 'category' => 'Networking', 'weight' => 1.0, 'text' => 'Seberapa tertarik Anda mempelajari sistem pemancar sinyal Wi-Fi, 5G, dan jaringan perangkat pintar (Internet of Things)?'],
        ];

        foreach ($questions as $index => $item) {
            TemplateQuestion::updateOrCreate(
                [
                    'template_id' => $template->id,
                    'code' => $item['code'],
                ],
                [
                    'category' => $item['category'],
                    'text' => $item['text'],
                    'weight' => $item['weight'],
                    'sort_order' => $index + 1,
                ]
            );
        }
    }
}
