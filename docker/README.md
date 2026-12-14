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

### 2. Mode Production (`docker-compose.prod.yml`)
Jalankan dari root project `platform_potensi`:
```powershell
docker compose -f docker/docker-compose.prod.yml up -d --build
```

Untuk seeding akun awal pertama kali di container Prod (hanya perlu 1x saat DB masih kosong):
```powershell
docker exec potensi_backend_prod php artisan db:seed --force
```

*(Jika dideploy ke domain/VPS, Anda dapat meng-override variabel saat menjalankan)*:
```powershell
$env:APP_URL="https://potensi.domainanda.com"
$env:FRONTEND_URL="https://potensi.domainanda.com"
$env:DB_PASSWORD="PasswordKuatProd2026!"
docker compose -f docker/docker-compose.prod.yml up -d --build
```

**Akses Production:**
- **Web App & API**: http://localhost (Port 80 standar Nginx)
  - Frontend React SPA: `http://localhost/`
  - Reverse Proxy API: `http://localhost/api/ping`

Untuk menghentikan:
```powershell
docker compose -f docker/docker-compose.prod.yml down
```
