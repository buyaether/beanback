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

## Revisi dan operasional

- Di halaman revisi, isi target bulat per bahan atau gunakan satu perintah per baris seperti `Kurangi Butter Croissant menjadi 18 pcs`. Target dan pemasok opsional dikirim sebagai `targets` dan `preferred`, diindeks menurut slot bahan. Kosong berarti otomatis. Target nol mengecualikan bahan. Kebutuhan bersih tetap berasal dari proyeksi. MOQ dan kelipatan tetap berlaku. Jika masih kurang, persetujuan diblokir. Mulai misi baru untuk menghapus batas revisi.
- Risiko tinggi berarti draf terblokir. Risiko sedang menandai perencanaan ulang atau penggunaan lebih dari 90% anggaran. Indikator ini hanya membantu peninjauan.
- Kasir memakai `GET /api/sales/preview` dengan delapan kuantitas `cart[]` sesuai urutan menu. Hasil hanya estimasi. Transaksi mengunci batch dan menghitung ulang FIFO. Tab Promo menyoroti paket yang menggunakan bahan hampir basi.
- Penerimaan menerima `expiries` sesuai urutan baris, dengan `expiry` sebagai cadangan untuk klien lama dan `condition_note` opsional. Isi tanggal setiap bahan yang datang. Pemasok asal berasal dari PO atau pilihan pemasok pada batch manual. Kode batch tetap otomatis sesuai PRD.
- Ketepatan pemasok dihitung dari PO yang lengkap dan tanggal penerimaan terakhir dalam WIB dibandingkan ETA. Nilai PO aktif menjumlahkan nilai penuh PO yang belum selesai, termasuk PO parsial. Gunakan hanya kontak sintetis.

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

## Dashboard dan akun

Jalankan migrasi dengan `php artisan migrate` dan bangun aset dengan `npm run build`. Buka /login untuk mencoba demo atau mendaftar sebagai Owner. /dashboard membaca transaksi toko dalam WIB. Akun baru memakai data awal sintetis dan menyimpan perubahan lintas sesi. Demo anonim hanya terikat sesi. Owner menambahkan staf melalui /settings. Setiap anggota memiliki email unik dan satu toko.

Untuk pemulihan kata sandi, atur APP_URL ke alamat aplikasi yang benar serta MAIL_MAILER dan pengirim sesuai penyedia email. Pengiriman melalui log dan array dinonaktifkan di luar tes agar tautan pemulihan tidak masuk log. Jalankan tes notifikasi tiruan dengan php artisan test --filter=AccountTest.

## Uji Google AI Studio

Isi `GEMINI_API_KEY` di `.env` lokal dari [Google AI Studio](https://aistudio.google.com/apikey). Jika `GEMINI_MODEL` kosong, BeanBack memakai `gemini-3.1-flash-lite`. Jalankan dari folder `beanback` dengan basis data lokal yang sudah dimigrasi.

```sh
php artisan config:clear
php artisan beanback:test-gemini
```

Perintah kedua memakai kuota satu permintaan dengan data sintetis dan menampilkan alat serta durasi jika berhasil. Untuk uji aplikasi, buat misi baru dengan kebutuhan positif dan periksa sumber Gemini di Jejak Agen. Draf awal demo memakai simulasi.
## Tanya AI

Tekan Tanya AI di kanan bawah halaman operasional. Panel mempertahankan percakapan saat ditutup dan dibuka kembali pada halaman yang sama. Halaman /chat juga tetap tersedia. POST /api/chat menerima question (maksimal 1.000 karakter) dan history opsional berisi hingga empat pasangan question dan answer. Respons memuat answer dan source. Akses Kasir dibatasi. Tanpa GEMINI_API_KEY, simulasi lokal menampilkan stok, anggaran atau pemasok. Dengan Gemini aktif, ringkasan data toko dan percakapan dikirim ke Gemini. Kegagalan layanan menghasilkan 503. Chat tidak mengubah data toko.

## Koreksi stok

Di Stok & Batch, pilih pensil untuk membuka /inventory/{batch}/edit. Isi sisa fisik dalam L, kg atau pcs dan batas pakai. Simpan melalui POST /demo dengan aksi editBatch, id, version, qty dan expiry. Nilai nol menandai batch habis. Aksi deleteBatch dengan id dan version mengosongkan stok dan menyembunyikan batch setelah konfirmasi. Keduanya mencatat perubahan di riwayat stok dan audit, serta menandai draf aktif sebagai usang. Kasir tidak memiliki akses ke koreksi stok.

## Kelola Menu

Jalankan `php artisan migrate` saat memperbarui instalasi lama. Dari Kasir Mini, pilih Kelola Menu (`/pos/menu`). Owner, Manager dan pengguna demo dapat membuka halaman tambah (`/pos/menu/create`) atau edit (`/pos/menu/{menu}/edit`). Kasir hanya dapat menjual menu aktif.

POST `/demo` menggunakan version dan action. Aksi createMenu dan editMenu menerima name, price dalam rupiah, category, photo (indeks foto bawaan 0–7 atau -1 untuk ilustrasi) serta recipe (takaran bulat per porsi dalam mL, g atau pcs sesuai urutan bahan). editMenu dan deleteMenu menerima id menu. Penghapusan mengarsipkan menu dan menjaga riwayat transaksi. Perubahan menu membuat draf pengadaan aktif menjadi usang.

GET `/api/menu` mengembalikan menu aktif dalam urutan slot. Setiap baris berisi nama, harga, resep, faktor hujan, kategori, ID, slot permanen dan indeks foto. Kirim cart sesuai urutan menu aktif terbaru. Pratinjau penjualan memerlukan satu jumlah untuk setiap menu aktif.

## Akses toko

Pendaftaran publik ditutup. Administrator dapat menjalankan `php artisan beanback:owner` di terminal server untuk membuat Owner toko baru. Owner masuk di `/login`, lalu memilih ikon Pengaturan toko di ujung kanan navigasi untuk mengelola pegawai atau mengubah nama toko.

## Foto profil dan audit

Jalankan `php artisan migrate` dan aktifkan ekstensi PHP GD untuk foto profil. Halaman /profile menyimpan foto persegi 192 px. PO & Audit Log menampilkan identitas saat aktivitas terjadi. API audit menambahkan pelaku sebagai elemen kelima setiap baris dan CSV menambah kolom Pelaku. Data lama tanpa identitas ditandai Pelaku belum tercatat.

## Mode akses

`DEMO_MODE=false` mewajibkan login untuk akses operasional serta menutup reset demo, pemulihan katalog awal dan simulasi penjualan. Mode ini mempertahankan isi toko, termasuk data contoh. Pengiriman tetap simulasi. Untuk membuka kembali demo, gunakan `DEMO_MODE=true` lalu jalankan `php artisan config:clear`.
