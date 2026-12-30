# BeanBack

Laravel 13, React 19, Inertia 3, Tailwind CSS 4 dan TypeScript. Lima halaman mengikuti [referensi desain](md/design.md) dan menggunakan data simulasi per sesi Laravel.

## Mencoba demo

Mulai dari Command Center. Draf empat hari sudah tersedia agar bisa langsung ditinjau. Buka alasan pembelian dan jejak simulasi, lalu setujui draf untuk mencoba PDF, perbandingan dua PO, penerimaan parsial dan audit. Penjualan atau perubahan katalog membuat draf aktif perlu dihitung ulang.

Laravel menyimpan stok, penjualan, katalog, hasil tiap langkah misi, persetujuan, PO, penerimaan, antrean pesan dan audit di database. Setiap sesi anonim hanya mendapat akses ke ruang kerjanya sendiri. Reset Demo menghapus data ruang kerja tersebut dan membuat contoh awal baru. Database menggunakan SQLite secara lokal. Target pengujian transaksi serentak adalah PostgreSQL.

## Alur pengadaan

1. Demo berisi tujuh hari penjualan sintetis dan satu kiriman susu 2 L dari sebelum periode demo. Simulasi kasir mencatat 10 transaksi Americano. Rekap harian memakai hari lengkap dalam WIB. Penjualan hari ini langsung mengurangi stok FIFO.
2. Gunakan mode simulasi cuaca, periode 4 hari dan Rp2.500.000 untuk reproduksi angka PRD. Draf contoh awal selalu dibuat secara lokal. Centang **Gunakan cuaca langsung Open-Meteo** sebelum menjalankan misi untuk memakai prakiraan Bogor. Cuaca gagal menghasilkan koreksi nol.
3. Halaman utama memanggil tiap langkah secara berurutan. Buka ulang halaman untuk melanjutkan misi. Sistem menghitung kebutuhan per hari dan membandingkan total keranjang termasuk ongkir per pemasok. Lead time 1 hari berarti pesanan tersedia sebelum konsumsi hari pertama. ETA mengikuti hari pertama bahan dalam PO dibutuhkan.
4. Pilih Jejak Agen untuk melihat sumber dan hasil alat. Perhitungan tetap dilakukan di PHP. Tanpa kunci Gemini, strategi lokal memilih pemasok termurah yang memenuhi syarat dan tidak menafsirkan instruksi bebas. Dengan kunci dan model, Gemini menerima tujuan, catatan dan kandidat sintetis untuk memilih alat evaluasi atau pengecualian pemasok.
5. Hanya persetujuan manusia pada draf aktif yang membuat PO, barang masuk dan outbox. Outbox demo tidak menghubungi pemasok sungguhan. Penerimaan mencatat jumlah aktual dan batas pakai. Untuk kiriman bertahap, masukkan jumlah parsial atau nol untuk item yang belum tiba.
6. Di Stok & Batch, pilih tambah batch dan opsi bahan baru untuk mengisi satuan, ambang serta umur simpan. Bahan tambahan dapat masuk katalog. Delapan menu demo tetap memakai resep awal.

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
node_modules/.bin/playwright.cmd test e2e/design.spec.ts --output=storage/framework/testing/results --timeout=115000
```

Pengujian Playwright memerlukan Chrome dan server Laravel aktif di http://127.0.0.1:8000. Pengujian memakai sesi baru tanpa data pengguna.

## Lingkungan

SQLite lokal menggunakan migrasi bawaan Laravel. Untuk PostgreSQL, aktifkan pdo_pgsql pada PHP yang dipakai, periksa dengan php -m, lalu isi DB_CONNECTION=pgsql dan DB_URL di .env dengan koneksi database khusus pengembangan. Periksa target sebelum menjalankan migrasi. Gunakan PostgreSQL terisolasi untuk uji konkurensi.

Jangan publikasikan .env. Gunakan WEATHER_MODE=fixture atau live. Untuk Gemini, isi GEMINI_API_KEY dan GEMINI_MODEL dengan model Developer API yang tersedia pada akun dan mendukung function calling. Setelah perubahan, bersihkan cache konfigurasi Laravel. Jika layanan model gagal, periksa konfigurasi dan pilih Coba Lagi. SIMULATE_MESSAGE_FAILURE=true menguji kegagalan percobaan pertama dan pengulangan outbox simulasi.

### Pengujian PostgreSQL

Gunakan database kosong khusus tes bernama beanback_test pada PostgreSQL lokal. Atur APP_ENV=testing, DB_CONNECTION=pgsql, DB_DATABASE=beanback_test, kredensial koneksi tes dan pdo_pgsql. Jalankan migrasi di database tes terlebih dahulu. Jalankan php tests/Concurrency.php untuk dua proses kasir dan dua persetujuan bersamaan. Skrip hanya berjalan pada database tes ini. Jangan arahkan PHPUnit ke database aplikasi karena RefreshDatabase membuat ulang tabel.

Lihat [PRD](md/PRD_BeanBack.md), [alur](md/FLOW.md) dan [arsitektur](md/TECH.md).
