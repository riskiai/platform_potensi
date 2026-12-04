# POTENSI
## Platform Rekomendasi Peminatan Akademik Berbasis Data

**Judul Proyek:**  
Perancangan Sistem Rekomendasi Peminatan Akademik Berbasis Data Menggunakan Machine Learning

**Nama Produk:**  
**POTENSI**

**Deskripsi Produk:**  
Platform Rekomendasi Peminatan Akademik Berbasis Data

**Studi Kasus Awal:**  
Rekomendasi peminatan Mahasiswa Prodi Informatika Universitas Siber Asia antara **Data Science** dan **Network**

---

# 1. Gambaran Umum Sistem

POTENSI adalah platform berbasis web yang membantu institusi pendidikan memberikan rekomendasi peminatan akademik kepada peserta didik berdasarkan data asesmen dan *pipeline* Machine Learning.

Platform ini dapat digunakan oleh:

- universitas,
- sekolah,
- lembaga pendidikan,
- atau institusi pendidikan lainnya.

Pada implementasi awal (MVP), POTENSI difokuskan pada rekomendasi peminatan Mahasiswa Prodi Informatika Universitas Siber Asia antara:

- **Data Science**
- **Network**

Pada tahap awal, mesin rekomendasi menggunakan algoritma **Cosine Similarity** untuk membandingkan vektor jawaban peserta dengan vektor profil referensi peminatan (mengatasi kondisi *cold-start*). Namun, arsitektur sistem dirancang fleksibel dan modular sehingga setiap institusi dapat menentukan sendiri:

- program akademik,
- kategori peminatan (*academic track*),
- asesmen dan indikator pertanyaan,
- data peserta,
- profil referensi / dataset,
- serta pengembangan model rekomendasi berbasis Machine Learning lanjutan seiring bertambahnya data historis.

---

# 2. Aktor Sistem

POTENSI memiliki tiga peran (*role*) utama:

## 2.1 Owner POTENSI

Owner POTENSI adalah pengelola utama platform POTENSI.

Tanggung jawab utama Owner POTENSI:

- login ke dashboard owner,
- melihat pengajuan pendaftaran institusi,
- memeriksa informasi dan kelengkapan institusi,
- menyetujui (*approve*) pendaftaran institusi,
- menolak (*reject*) pendaftaran institusi,
- mengaktifkan atau menonaktifkan institusi jika diperlukan,
- melakukan monitoring penggunaan platform.

Owner POTENSI **tidak membuat institusi secara manual**. Institusi melakukan pendaftaran mandiri melalui Admin PIC Institusi.

---

## 2.2 Admin PIC Institusi

Admin PIC Institusi adalah perwakilan resmi (PIC) dari sekolah atau universitas yang mendaftarkan dan mengelola institusinya di POTENSI.

Contoh:

```text
Institusi:
Universitas Siber Asia

Admin PIC Institusi:
Admin Akademik Prodi Informatika
```

Tanggung jawab utama Admin PIC Institusi:

- melakukan registrasi institusi,
- menunggu persetujuan Owner POTENSI,
- login setelah institusi disetujui,
- mengelola profil institusi,
- membuat *academic program*,
- membuat *academic track* (kategori peminatan),
- membuat asesmen dan pertanyaan indikator,
- membuat dan mengelola akun peserta,
- menyiapkan profil referensi peminatan / dataset,
- mengonfigurasi, mengevaluasi, dan mengaktifkan model rekomendasi,
- melihat hasil rekomendasi peserta.

---

## 2.3 Peserta

Peserta adalah siswa atau mahasiswa yang mengikuti asesmen peminatan akademik.

Peserta tidak melakukan registrasi mandiri. Akun Peserta dibuat dan dikelola oleh Admin PIC Institusi.

Tanggung jawab utama Peserta:

- login menggunakan akun yang diberikan institusi,
- melihat daftar asesmen yang tersedia,
- mengisi dan mengirimkan (*submit*) asesmen,
- melihat hasil rekomendasi peminatan beserta tingkat kecocokannya,
- melihat histori asesmen.

---

# 3. Konsep Registrasi Institusi

Pendaftaran institusi dilakukan oleh Admin PIC Institusi.

Flow:

```text
Admin PIC Institusi
       │
       ▼
Registrasi Institusi
       │
       ▼
Mengisi Data Institusi & PIC
       │
       ▼
Submit Registration
       │
       ▼
Status: PENDING
       │
       ▼
Owner POTENSI Review
       │
       ├───────────────┐
       │               │
       ▼               ▼
   APPROVED         REJECTED
       │               │
       ▼               ▼
Institusi Aktif     Perbaiki Data /
       │            Daftar Kembali
       ▼
Admin PIC Institusi
dapat mengakses dashboard
```

---

# 4. Status Institusi

Status institusi di dalam sistem:

```text
PENDING
APPROVED
REJECTED
INACTIVE
```

- **PENDING:** Institusi sudah melakukan registrasi tetapi belum diperiksa oleh Owner POTENSI.
- **APPROVED:** Institusi sudah disetujui dan Admin PIC Institusi dapat menggunakan seluruh fitur utama POTENSI.
- **REJECTED:** Pendaftaran ditolak dan Admin PIC Institusi harus memperbaiki data atau melakukan registrasi ulang.
- **INACTIVE:** Institusi sebelumnya aktif tetapi dinonaktifkan sementara oleh Owner POTENSI.

---

# 5. Business Flow Utama

```text
ADMIN PIC INSTITUSI
      │
      ▼
Registrasi Institusi
      │
      ▼
Mengisi Data Institusi & PIC
      │
      ▼
Submit Pendaftaran
      │
      ▼
Status PENDING
      │
      ▼
OWNER POTENSI
      │
      ▼
Review Pendaftaran
      │
      ├────────────────────┐
      │                    │
      ▼                    ▼
   APPROVE               REJECT
      │                    │
      ▼                    ▼
Institusi Aktif        Registrasi Ditolak
      │
      ▼
ADMIN PIC INSTITUSI
      │
      ├── Kelola Profil Institusi
      ├── Membuat Academic Program
      ├── Membuat Academic Track
      ├── Membuat Asesmen & Pertanyaan
      ├── Membuat Akun Peserta
      ├── Menyiapkan Profil Referensi / Dataset
      └── Konfigurasi & Aktivasi Model Rekomendasi
                       │
                       ▼
                 Model Aktif
                       │
                       ▼
                    PESERTA
                       │
                       ▼
                     Login
                       │
                       ▼
              Melihat Asesmen
                       │
                       ▼
                Isi Asesmen
                       │
                       ▼
               Submit Asesmen
                       │
                       ▼
               Validasi Jawaban
                       │
                       ▼
           Pembentukan Vektor Fitur
                       │
                       ▼
      ML Pipeline (Baseline: Cosine Similarity)
                       │
                       ▼
            Kalkulasi Tingkat Kecocokan
                       │
             ┌─────────┴─────────┐
             ▼                   ▼
       Data Science           Network
          86%                   42%
             │
             ▼
        Recommendation
                       │
                       ▼
       Result Dashboard
```

---

# 6. Tahapan Business Flow

## 6.1 Tahap 1 — Registrasi Institusi

Admin PIC Institusi membuka POTENSI dan memilih menu **Daftar Institusi**, lalu mengisi:

```text
Nama Institusi
Jenis Institusi (Sekolah / Universitas / Lembaga)
Alamat
Email Institusi
Nomor Telepon
Nama Admin PIC
Email Admin PIC
Password Admin PIC
Dokumen Pendukung (opsional)
```

Setelah submit:

```text
Registration Status = PENDING
```

## 6.2 Tahap 2 — Approval oleh Owner POTENSI

Owner POTENSI membuka menu **Pending Institution Registration**, memeriksa kelengkapan data institusi dan PIC, lalu memilih **APPROVE** atau **REJECT**.

Jika disetujui:

```text
Institution Status = APPROVED
```

Admin PIC Institusi dapat login dan mulai melakukan konfigurasi sistem.

---

# 7. Flow Setelah Institusi Disetujui

```text
Admin PIC Institusi
       │
       ▼
Login
       │
       ▼
Dashboard Institusi
       │
       ├── Academic Program
       ├── Academic Track
       ├── Asesmen & Pertanyaan
       ├── Manajemen Peserta
       ├── Profil Referensi / Dataset
       └── Konfigurasi Model Rekomendasi
```

---

# 8. Academic Program dan Academic Track

Contoh pada studi kasus awal:

```text
Institusi:
Universitas Siber Asia

Academic Program:
Peminatan Prodi Informatika

Academic Track:
├── Data Science
└── Network
```

*Academic Track* merupakan kategori target hasil rekomendasi peminatan.

---

# 9. Setup Asesmen

Admin PIC Institusi membuat asesmen beserta pertanyaan indikator yang terhubung dengan dimensi/fitur peminatan.

Contoh:

```text
Asesmen:
Asesmen Peminatan Informatika
```

Contoh pertanyaan (Skala Likert 1–5):

```text
1. Saya tertarik melakukan analisis dan pengolahan data.        [1 2 3 4 5]
2. Saya tertarik menggunakan bahasa pemrograman untuk data.    [1 2 3 4 5]
3. Saya tertarik mempelajari Machine Learning dan AI.          [1 2 3 4 5]
4. Saya tertarik mempelajari arsitektur jaringan komputer.     [1 2 3 4 5]
5. Saya tertarik mengelola server dan infrastruktur jaringan.  [1 2 3 4 5]
```

---

# 10. Pembuatan Akun Peserta

Peserta tidak melakukan registrasi sendiri. Admin PIC Institusi membuatkan akun Peserta melalui menu manajemen peserta.

Flow:

```text
Admin PIC Institusi
       │
       ▼
Menu Peserta
       │
       ▼
Tambah Peserta (Manual / Import)
       │
       ▼
Akun Peserta Dibuat
       │
       ▼
Peserta Mendapatkan Akses Login
```

Contoh data peserta:

```text
Nama       : Mahasiswa A
Email      : mahasiswa@unsia.ac.id
Role       : Peserta
Institusi  : Universitas Siber Asia
```

---

# 11. Profil Referensi, Dataset, dan Mesin Rekomendasi

## 11.1 Pendekatan Tahap Awal (MVP — Cosine Similarity)

Pada tahap awal, Admin PIC Institusi menyiapkan **Vektor Profil Referensi** untuk setiap *Academic Track* berdasarkan indikator asesmen.

Contoh matriks profil referensi:

| Academic Track | Data Analysis | Programming | AI Interest | Networking | Infrastructure |
|---|---:|---:|---:|---:|---:|
| **Data Science** | 5 | 5 | 5 | 2 | 1 |
| **Network** | 2 | 2 | 1 | 5 | 5 |

Saat Peserta mengirimkan jawaban asesmen, jawaban dikonversi menjadi vektor numerik $A$ lalu dibandingkan dengan vektor profil referensi tiap peminatan $B$ menggunakan **Cosine Similarity**:

$$\text{Cosine Similarity}(A, B) = \frac{A \cdot B}{\|A\| \|B\|}$$

Semakin mendekati $1$ (atau $100\%$), semakin tinggi tingkat kecocokan peserta terhadap peminatan tersebut.

## 11.2 Skalabilitas Pipeline Machine Learning

Arsitektur layanan ML pada POTENSI dibangun secara modular menggunakan **Python & Scikit-learn**. Seiring terkumpulnya data historis asesmen, nilai akademik, maupun dataset berlabel dari institusi, mesin rekomendasi dapat dikembangkan untuk mendukung pelatihan model *Unsupervised* (seperti *Clustering*) maupun *Supervised Machine Learning* tanpa mengubah alur utama aplikasi.

Flow pengelolaan model:

```text
Profil Referensi / Dataset
          ↓
Validasi Struktur Fitur
          ↓
Konfigurasi / Training Model
          ↓
Evaluasi / Pengujian Model
          ↓
Model Ready
          ↓
Aktifkan Model
```

---

# 12. Flow Peserta

Setelah prasyarat terpenuhi:

```text
Institusi = APPROVED
Model     = ACTIVE
Asesmen   = PUBLISHED
Peserta   = ACTIVE
```

Peserta dapat menjalankan asesmen dengan alur:

```text
Peserta
   │
   ▼
Login
   │
   ▼
Melihat Asesmen Aktif
   │
   ▼
Mengisi Asesmen
   │
   ▼
Submit Asesmen
   │
   ▼
Validasi Jawaban
   │
   ▼
Proses Rekomendasi (Cosine Similarity / ML Service)
   │
   ▼
Simpan Hasil Rekomendasi
   │
   ▼
Peserta Melihat Hasil & Tingkat Kecocokan
```

---

# 13. Use Case Diagram Utama

```mermaid
flowchart LR

    OP[Owner POTENSI]
    AP[Admin PIC Institusi]
    PS[Peserta]

    subgraph POTENSI

        LOGIN[Login]

        REG[Registrasi Institusi]
        SUBMITREG[Submit Registration]

        REVIEW[Review Registration]
        APPROVE[Approve Institusi]
        REJECT[Reject Institusi]
        MONITOR[Monitoring Platform]

        PROFILE[Kelola Profil Institusi]
        PROGRAM[Kelola Academic Program]
        TRACK[Kelola Academic Track]
        ASSESSMENT[Kelola Asesmen]
        QUESTION[Kelola Pertanyaan]
        PARTICIPANT[Kelola Peserta]
        DATASET[Kelola Profil Referensi / Dataset]
        CONFIGML[Konfigurasi / Training Model]
        VALIDATEDATA[Validasi Data Fitur]
        EVALUATE[Evaluasi Model]
        ACTIVATE[Aktifkan Model]
        VIEWRESULT[Lihat Hasil Rekomendasi]

        VIEWASSESS[Lihat Asesmen]
        FILL[Isi Asesmen]
        SUBMIT[Submit Asesmen]
        VALIDATEANSWER[Validasi Jawaban]
        PREDICT[Hitung Rekomendasi Peminatan]
        SAVERESULT[Simpan Rekomendasi]
        VIEWRECOMMENDATION[Lihat Rekomendasi]
        VIEWSCORE[Lihat Skor Kecocokan]
        HISTORY[Lihat Histori]

    end

    AP --> REG
    REG -. include .-> SUBMITREG

    OP --> LOGIN
    OP --> REVIEW
    OP --> MONITOR

    REVIEW -. extend .-> APPROVE
    REVIEW -. extend .-> REJECT

    AP --> LOGIN
    AP --> PROFILE
    AP --> PROGRAM
    AP --> TRACK
    AP --> ASSESSMENT
    AP --> PARTICIPANT
    AP --> DATASET
    AP --> CONFIGML
    AP --> EVALUATE
    AP --> ACTIVATE
    AP --> VIEWRESULT

    ASSESSMENT -. include .-> QUESTION
    CONFIGML -. include .-> VALIDATEDATA
    CONFIGML -. include .-> EVALUATE
    ACTIVATE -. extend .-> EVALUATE

    PS --> LOGIN
    PS --> VIEWASSESS
    PS --> FILL
    PS --> SUBMIT
    PS --> VIEWRECOMMENDATION
    PS --> HISTORY

    SUBMIT -. include .-> VALIDATEANSWER
    SUBMIT -. include .-> PREDICT
    PREDICT -. include .-> SAVERESULT
    VIEWRECOMMENDATION -. include .-> VIEWSCORE
```

---

# 14. Deskripsi Use Case Owner POTENSI

| Kode | Use Case | Deskripsi |
|---|---|---|
| UC-OP-01 | Login | Owner POTENSI masuk ke dashboard pengelola platform |
| UC-OP-02 | Review Registration | Melihat dan memeriksa pengajuan pendaftaran institusi |
| UC-OP-03 | Approve Institusi | Menyetujui institusi agar dapat menggunakan POTENSI |
| UC-OP-04 | Reject Institusi | Menolak pengajuan pendaftaran institusi |
| UC-OP-05 | Monitoring Platform | Melihat statistik penggunaan dan status seluruh institusi |

---

# 15. Deskripsi Use Case Admin PIC Institusi

| Kode | Use Case | Deskripsi |
|---|---|---|
| UC-AP-01 | Registrasi Institusi | PIC sekolah/universitas mendaftarkan institusi ke POTENSI |
| UC-AP-02 | Login | Masuk ke dashboard institusi setelah status APPROVED |
| UC-AP-03 | Kelola Profil Institusi | Memperbarui data dan informasi institusi |
| UC-AP-04 | Kelola Academic Program | Membuat dan mengatur program akademik |
| UC-AP-05 | Kelola Academic Track | Menentukan pilihan kategori peminatan |
| UC-AP-06 | Kelola Asesmen | Membuat dan memublikasikan asesmen |
| UC-AP-07 | Kelola Pertanyaan | Menyusun pertanyaan indikator asesmen |
| UC-AP-08 | Kelola Peserta | Membuat dan mengelola akun siswa/mahasiswa |
| UC-AP-09 | Kelola Profil Referensi / Dataset | Menyiapkan vektor profil referensi atau dataset latih |
| UC-AP-10 | Konfigurasi / Training Model | Menyiapkan model Cosine Similarity / ML pipeline |
| UC-AP-11 | Evaluasi Model | Menguji dan melihat performa hasil rekomendasi |
| UC-AP-12 | Aktifkan Model | Mengaktifkan model untuk digunakan pada asesmen |
| UC-AP-13 | Lihat Hasil Rekomendasi | Melihat rekapitulasi hasil rekomendasi seluruh peserta |

---

# 16. Deskripsi Use Case Peserta

| Kode | Use Case | Deskripsi |
|---|---|---|
| UC-PS-01 | Login | Peserta masuk menggunakan akun yang dibuat Admin PIC Institusi |
| UC-PS-02 | Lihat Asesmen | Melihat daftar asesmen yang sedang aktif |
| UC-PS-03 | Isi Asesmen | Menjawab seluruh pertanyaan indikator |
| UC-PS-04 | Submit Asesmen | Mengirimkan jawaban asesmen ke sistem |
| UC-PS-05 | Validasi Jawaban | Sistem memastikan seluruh jawaban terisi lengkap |
| UC-PS-06 | Hitung Rekomendasi | Sistem memproses vektor jawaban melalui ML Service |
| UC-PS-07 | Simpan Rekomendasi | Sistem menyimpan hasil rekomendasi dan skor kecocokan |
| UC-PS-08 | Lihat Rekomendasi | Peserta melihat peminatan yang direkomendasikan |
| UC-PS-09 | Lihat Skor Kecocokan | Peserta melihat persentase kecocokan tiap peminatan |
| UC-PS-10 | Lihat Histori | Peserta melihat riwayat asesmen sebelumnya |

---

# 17. End-to-End System Flow

```text
Peserta
   │
   ▼
Web Frontend (React + TypeScript)
   │
   │ Submit Asesmen (REST API)
   ▼
Backend REST API (Laravel)
   │
   ├── Validasi User & Role
   ├── Validasi Status Institusi
   ├── Validasi Kelengkapan Asesmen
   ├── Simpan Jawaban ke MySQL
   └── Bentuk Vektor Fitur Peserta
             │
             ▼
    Python ML Service (FastAPI + Scikit-learn)
             │
             ▼
    Cosine Similarity / Active ML Model
             │
             ▼
    Rekomendasi + Skor Kecocokan (%)
             │
             ▼
       Backend REST API
             │
             ├── Simpan Hasil Rekomendasi
             └── Simpan Skor per Track
             │
             ▼
       MySQL Database
             │
             ▼
       Response ke Frontend
             │
             ▼
    Dashboard Hasil Rekomendasi
```

---

# 18. Sequence Flow Registrasi Institusi

```mermaid
sequenceDiagram

    participant AP as Admin PIC Institusi
    participant FE as Web Frontend
    participant BE as Backend API
    participant DB as MySQL
    participant OP as Owner POTENSI

    AP->>FE: Isi Form Registrasi Institusi
    FE->>BE: Submit Registration
    BE->>DB: Simpan Data Institusi (Status: PENDING)

    OP->>BE: Lihat Daftar Pending Registration
    BE->>DB: Ambil Data Registrasi
    DB-->>BE: Data Registrasi
    BE-->>OP: Tampilkan Detail Institusi

    OP->>BE: Approve Institusi
    BE->>DB: Update Status = APPROVED

    BE-->>AP: Institusi Aktif (Siap Login)
```

---

# 19. Sequence Flow Submit Asesmen

```mermaid
sequenceDiagram

    participant PS as Peserta
    participant FE as Web Frontend
    participant BE as Backend API
    participant DB as MySQL
    participant ML as Python ML Service

    PS->>FE: Login & Isi Asesmen
    PS->>FE: Submit Asesmen

    FE->>BE: Kirim Jawaban Asesmen

    BE->>BE: Validasi User, Institusi & Asesmen
    BE->>DB: Simpan Jawaban Peserta

    BE->>ML: Kirim Vektor Jawaban + Profil Referensi / Model ID
    ML->>ML: Hitung Cosine Similarity / Prediksi Model

    ML-->>BE: Hasil Rekomendasi + Skor Kecocokan

    BE->>DB: Simpan Rekomendasi & Skor
    BE-->>FE: Response Hasil Rekomendasi

    FE-->>PS: Tampilkan Dashboard Rekomendasi
```

---

# 20. Arsitektur Integrasi

```text
┌──────────────────────────────┐
│          FRONTEND            │
│      React + TypeScript      │
└──────────────┬───────────────┘
               │
               │ REST API
               ▼
┌──────────────────────────────┐
│           BACKEND            │
│      Laravel REST API        │
│                              │
│ - Authentication & RBAC      │
│ - Institution Registration   │
│ - Approval Process           │
│ - Assessment Management      │
│ - Participant Management     │
│ - Feature Vector Builder     │
└──────────────┬───────────────┘
               │
       ┌───────┴─────────┐
       │                 │
       ▼                 ▼
     MySQL        Python ML Service
   Database     (FastAPI + Scikit-learn)
                         │
                         ▼
               Cosine Similarity (MVP)
               & Modular ML Pipeline
                         │
                         ▼
               Recommendation + Score
```

---

# 21. Ringkasan Hak Akses

| Fitur | Owner POTENSI | Admin PIC Institusi | Peserta |
|---|---:|---:|---:|
| Registrasi Institusi | Tidak | Ya | Tidak |
| Review Registration | Ya | Tidak | Tidak |
| Approve / Reject Institusi | Ya | Tidak | Tidak |
| Monitoring Platform | Ya | Tidak | Tidak |
| Kelola Profil Institusi | Tidak | Ya | Tidak |
| Kelola Academic Program | Tidak | Ya | Tidak |
| Kelola Academic Track | Tidak | Ya | Tidak |
| Kelola Asesmen & Pertanyaan | Tidak | Ya | Tidak |
| Kelola Akun Peserta | Tidak | Ya | Tidak |
| Kelola Profil Referensi / Dataset | Tidak | Ya | Tidak |
| Konfigurasi / Aktivasi Model | Tidak | Ya | Tidak |
| Isi Asesmen | Tidak | Tidak | Ya |
| Lihat Hasil Rekomendasi | Monitoring | Ya | Ya |

---

# 22. Kesimpulan

Alur bisnis POTENSI berfokus pada tiga peran utama (**Owner POTENSI**, **Admin PIC Institusi**, dan **Peserta**) dengan prinsip:

> **Registrasi Institusi → Approval Owner POTENSI → Setup Asesmen & Profil Referensi → Mesin Rekomendasi (Cosine Similarity / ML Pipeline) → Dashboard Rekomendasi Peserta**

Pendekatan ini memastikan sistem dapat langsung berjalan secara akurat pada tahap awal (MVP) menggunakan **Cosine Similarity**, sekaligus tetap siap dikembangkan ke model *Machine Learning* yang lebih kompleks seiring bertambahnya data historis institusi.