# BeanBack

Laravel 13, React 19, Inertia 3, Tailwind CSS 4 dan TypeScript. Lima halaman pratinjau tersedia tanpa login. Modul operasional masih dalam perencanaan.

## Menjalankan salinan baru

Gunakan PHP 8.4 dengan pdo_sqlite, Composer 2, Node 26 dan npm 11. Jalankan dari folder yang memuat artisan. Buat kunci hanya sekali untuk instalasi baru.

```powershell
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env; php artisan key:generate }
if (!(Test-Path database/database.sqlite)) { New-Item database/database.sqlite -ItemType File }
php artisan migrate
npm.cmd ci
npm.cmd run build
php artisan serve
```

Buka http://127.0.0.1:8000. Untuk perubahan frontend secara langsung jalankan npm.cmd run dev pada terminal kedua.

## Pengujian

```powershell
php artisan test
npm.cmd run typecheck
npm.cmd run build
```

## Lingkungan

SQLite lokal menggunakan migrasi bawaan Laravel. Untuk PostgreSQL, aktifkan pdo_pgsql pada PHP yang dipakai, periksa dengan php -m, lalu isi DB_CONNECTION=pgsql dan DB_URL di .env dengan koneksi database khusus pengembangan. Periksa target sebelum menjalankan migrasi. Gunakan PostgreSQL terisolasi untuk uji konkurensi.

Jangan publikasikan .env. DEMO_MODE, WEATHER_MODE, GEMINI_API_KEY dan GEMINI_MODEL tersedia di config/beanback.php sebagai persiapan integrasi. Belum ada permintaan layanan luar dari aplikasi.

Lihat [PRD](md/PRD_BeanBack.md), [alur](md/FLOW.md) dan [arsitektur](md/TECH.md).
