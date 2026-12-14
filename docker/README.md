# Konfigurasi Docker (Platform Potensi)

File konfigurasi Docker terletak langsung di dalam folder `docker/`:

```text
docker/
├── docker-compose.dev.yml       # Mode Development (Live reload HMR)
├── docker-compose.prod.yml      # Mode Production (Optimized Nginx + PHP-FPM + Opcache)
└── README.md                    # Dokumentasi penggunaan Docker
```

> [!NOTE]
> Environment dimuat dari masing-masing project:
> - **Backend**: [`../potensi_backend/.env`](../potensi_backend/.env)
> - **Frontend (Dev)**: [`../potensi_frontend/.env`](../potensi_frontend/.env)
> - **Frontend (Prod)**: Di-build dengan `VITE_API_URL=/api` & `VITE_USE_MOCK=false` (Nginx melakukan reverse proxy `/api` ke container `backend:8000`).

---

## 🛠️ Cara Menjalankan

### 1. Mode Development (`docker-compose.dev.yml`)
Jalankan dari root project `platform_potensi` *(pastikan `DB_HOST=db` di `potensi_backend/.env` dan matikan `php artisan serve` / `npm run dev` lokal terlebih dahulu)*:
```powershell
docker compose -f docker/docker-compose.dev.yml up -d --build
```

Untuk migrasi & seeding pertama kali di container Dev:
```powershell
docker exec potensi_backend_dev php artisan migrate:fresh --seed
```

**Akses Development:**
- **Frontend (Live Reload)**: http://localhost:5180
- **Backend API**: http://localhost:8000/api/ping
- **MySQL Container**: Port `3307` pada host (`db_potensi_v2`, user `root`, tanpa password)

Untuk menghentikan:
```powershell
docker compose -f docker/docker-compose.dev.yml down
```

---

### 2. Mode Production (`docker-compose.prod.yml` — VPS Shared MySQL)
Terhubung langsung ke external network `mysql_shared` (`DB_HOST=mysql-global`) dan bind ke `127.0.0.1:18085` (di belakang Nginx host + Certbot).

Pastikan `potensi_backend/.env` sudah diisi lengkap (`APP_KEY`, `APP_URL`, `FRONTEND_URL`, `DB_*` ke `mysql-global`, dan `MAIL_*`), lalu jalankan dari root project `platform_potensi`:
```bash
docker compose -f docker/docker-compose.prod.yml up -d --build
```

Untuk seeding akun awal pertama kali di container Prod (hanya perlu 1x saat DB masih kosong):
```bash
docker exec potensi_backend_prod php artisan db:seed --force
```

**Akses Production (Internal VPS / Reverse Proxy Nginx Host):**
- **Web App & API**: `http://127.0.0.1:18085` (diteruskan oleh Nginx host + SSL Certbot ke domain publik)
  - Cek API dari VPS: `curl -s http://127.0.0.1:18085/api/ping`

Untuk menghentikan:
```bash
docker compose -f docker/docker-compose.prod.yml down
```
