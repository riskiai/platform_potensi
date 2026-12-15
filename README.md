# Platform POTENSI

**POTENSI** adalah platform **Sistem Rekomendasi Peminatan Akademik Terpadu** berbasis web (multi-institusi) yang membantu perguruan tinggi dan lembaga pendidikan memetakan minat akademik mahasiswa secara objektif melalui asesmen daring berbasis **Weighted Cosine Similarity**.

Proyek ini dikembangkan untuk Tugas Kelompok mata kuliah *Perancangan dan Pengembangan Teknologi Informasi dan Komunikasi (PPPTIK)* — **Universitas Siber Asia (UNSIA)**.

---

## 🎯 Gambaran Bisnis & Studi Kasus

- **Bersifat Umum & Fleksibel (Multi-Institusi):** Setiap institusi pendidikan dapat mendaftar secara mandiri, lalu mengelola program studi, track peminatan, bank soal, dan daftar pesertanya sendiri sesuai kurikulum masing-masing.
- **Studi Kasus Uji Coba Awal:** Implementasi awal diuji coba pada **Program Studi Informatika — Universitas Siber Asia (UNSIA)** dengan dua track peminatan utama (*Data Science* dan *Networking*) beserta template 20 butir soal peminatan berskala Likert `1–5`.
- **Perhitungan Otomatis Berbasis Data:** Jawaban kuesioner peserta dicocokkan terhadap vektor profil ideal setiap track akademik menggunakan algoritma **Weighted Cosine Similarity** yang dapat dikelola versinya oleh Platform Owner.

---

## 🔄 Alur Bisnis Utama

1. **Pendaftaran & Aktivasi Institusi:** Institusi mengajukan kemitraan secara daring dan dapat memantau status pengajuan menggunakan nomor registrasi. Setelah disetujui oleh **Platform Owner**, akun institusi dan kredensial **Admin Institusi** otomatis aktif serta dikirimkan melalui email.
2. **Persiapan Assessment oleh Admin Institusi:** Admin mengatur profil institusi, program akademik, track peminatan, bank soal (buat mandiri atau impor dari template platform), mendaftarkan peserta, lalu memublikasikan assessment dengan seleksi soal & peserta yang dapat disesuaikan.
3. **Pengerjaan Assessment oleh Peserta:** Peserta masuk menggunakan akun yang dibuatkan institusi dan mengerjakan kuesioner minat berskala `1–5` (*Sangat Tidak Tertarik* hingga *Sangat Tertarik*) dengan penyimpanan draf otomatis ke server.
4. **Hasil Rekomendasi Peminatan:** Setelah jawaban dikirim, backend menghitung skor kecocokan menggunakan model **Cosine Similarity** aktif. Peserta langsung melihat peminatan paling sesuai beserta narasi panduannya, sementara Admin Institusi dapat meninjau rincian skor kecocokan seluruh track pada detail peserta.

---

## 👥 Peran & Fitur Utama

| Peran | Tanggung Jawab & Fitur Utama |
| :--- | :--- |
| **Publik / Umum** | Landing page informatif, pendaftaran mitra institusi, cek status pengajuan registrasi, login, dan ubah kata sandi. |
| **Platform Owner** | Tinjau & setujui/tolak pengajuan institusi, kelola daftar institusi & status aktif, kelola **Template Bank Soal**, kelola versi & uji simulasi model **Cosine Similarity**, serta monitoring status API platform. |
| **Admin Institusi** | Kelola profil & kontak institusi, **Program Akademik**, **Track Akademik**, **Bank Soal** (CRUD, impor template, reset per program), **Peserta** (CRUD, status aktif, detail hasil rekomendasi per track), dan **Manajemen Assessment** (draft/publish dengan seleksi soal & peserta). |
| **Peserta** | Dashboard ringkas, daftar **Assessment Saya**, pengerjaan kuesioner skala `1–5` (auto-save draf), tampilan hasil rekomendasi peminatan + narasi, **Riwayat Assessment**, serta profil akun. |

---

## 📁 Struktur Folder Proyek

```text
platform_potensi/
├── potensi_backend/             # Backend REST API (Laravel + PHP 8.3 + MySQL 8 + Sanctum)
│   ├── app/
│   │   ├── Http/Controllers/Api/
│   │   ├── Models/
│   │   └── Services/            # CosineSimilarityService
│   ├── database/                # Migrations & Seeders (master template, model, akun demo)
│   ├── routes/api.php
│   └── Dockerfile.dev & Dockerfile
│
├── potensi_frontend/            # Frontend Client SPA (React 19 + TypeScript + Vite 8 + Tailwind v4)
│   ├── src/
│   │   ├── features/            # landing, registration, auth, owner, institution, participant
│   │   ├── services/            # Integrasi REST API
│   │   └── components/
│   └── Dockerfile.dev & Dockerfile
│
├── docker/                      # Konfigurasi container
│   ├── docker-compose.dev.yml   # Mode Development (HMR + MySQL lokal)
│   ├── docker-compose.prod.yml  # Mode Production (Nginx SPA + Reverse Proxy /api + Shared MySQL)
│   └── README.md
│
└── docs_platform_potensi/       # Dokumentasi proyek (Proposal, analisis, perancangan, API spec)
```

---

## ⚡ Cara Menjalankan

### 1. Menjalankan secara Lokal (Tanpa Docker)

- **Backend** (pastikan MySQL berjalan dan `.env` sudah disesuaikan):
  ```powershell
  cd potensi_backend
  php artisan migrate --seed
  php artisan serve
  ```
  *(Berjalan di `http://127.0.0.1:8000`)*

- **Frontend**:
  ```powershell
  cd potensi_frontend
  npm install
  npm run dev
  ```
  *(Berjalan di `http://localhost:5180`)*

### 2. Akun Demo Hasil Seeder

Setelah menjalankan `php artisan migrate --seed`, akun uji coba berikut tersedia (kata sandi default: `password`):

| Peran | Email |
| :--- | :--- |
| **Platform Owner** | `owner@potensi.test` |
| **Admin Institusi** | `admin@kampus.test` |
| **Peserta** | `peserta@kampus.test` |

### 3. Menjalankan via Docker

Environment dimuat otomatis dari file `.env` masing-masing service (`potensi_backend/.env` dan `potensi_frontend/.env`).

- **Mode Development**:
  ```powershell
  docker compose -f docker/docker-compose.dev.yml up -d --build
  ```
- **Mode Production**:
  ```powershell
  docker compose -f docker/docker-compose.prod.yml up -d --build
  ```
