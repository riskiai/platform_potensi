# Platform POTENSI

**POTENSI** adalah platform **Sistem Rekomendasi Peminatan Akademik** berbasis web (multi-institusi) yang membantu institusi pendidikan memetakan minat akademik mahasiswa secara terukur menggunakan metode **Weighted Cosine Similarity**.

Dikembangkan sebagai proyek Tugas Kelompok mata kuliah *Perancangan dan Pengembangan Teknologi Informasi dan Komunikasi (PPPTIK)* — **Universitas Siber Asia (UNSIA)**.

---

## Alur Bisnis

1. **Pendaftaran Institusi** — Institusi mengajukan kemitraan secara online dan menerima akses akun admin melalui email setelah disetujui.
2. **Pengaturan Assessment** — Admin institusi mengelola program akademik, track peminatan, bank soal (mandiri atau dari template), serta daftar peserta.
3. **Pengerjaan Kuesioner** — Peserta mengisi kuesioner minat berskala `1–5` secara daring sesuai program akademiknya.
4. **Rekomendasi Peminatan** — Sistem menghitung kecocokan jawaban terhadap tiap track menggunakan *Cosine Similarity* dan menyajikan hasil rekomendasi secara otomatis.

---

## Peran Pengguna

- **Platform Owner** — Menyetujui pendaftaran institusi, mengelola institusi mitra, menyediakan template bank soal standar, dan mengelola versi model rekomendasi.
- **Admin Institusi** — Mengelola profil institusi, program studi, track peminatan, bank soal, peserta, publikasi assessment, serta meninjau detail hasil rekomendasi peserta.
- **Peserta** — Mengikuti assessment yang ditugaskan, melihat hasil rekomendasi peminatan utama beserta panduannya, dan mengakses riwayat pengerjaan.

---

## Cakupan & Studi Kasus Awal

Platform dirancang **fleksibel untuk berbagai institusi dan program studi**. Sebagai implementasi uji coba awal, POTENSI diterapkan pada **Program Studi Informatika — Universitas Siber Asia (UNSIA)** dengan dua track peminatan: **Data Science** dan **Networking**.
