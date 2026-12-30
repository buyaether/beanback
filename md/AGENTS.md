# Panduan agen coding BeanBack

Berlaku untuk seluruh repositori. Gunakan bahasa Indonesia untuk komunikasi tim dan teks antarmuka. Pertahankan nama BeanBack, istilah bisnis dan nama tombol pada PRD. Gunakan nama teknis yang konsisten dengan kode di sekitarnya.

## Sebelum mengubah kode

1. Baca [PRD_BeanBack.md](./PRD_BeanBack.md) untuk ruang lingkup dan kriteria penerimaan, [FLOW.md](./FLOW.md) untuk transisi pengguna, serta [TECH.md](./TECH.md) untuk arsitektur dan kontrak API.
2. Periksa status Git dan skrip proyek. Hormati perubahan pengguna. Tentukan cerita yang dikerjakan, prasyarat dan hasil yang dapat diuji. Jika dokumen berbeda, utamakan instruksi pengguna terbaru dan kriteria penerimaan PRD. Laporkan perbedaan yang memengaruhi hasil.
3. Kerjakan perubahan yang terkait tugas. Saat menerima satu cerita Ralph, implementasikan dan uji cerita itu di worktree yang diberikan. Biarkan runner menangani checkpoint Git. Jangan bergantung pada berkas yang belum di-commit atau dependensi lokal dari worktree lain.

## Peta pekerjaan

| ID | Hasil | Prasyarat |
|---|---|---|
| T1 | Demo anonim, isolasi sesi, reset dan fondasi pengujian | — |
| T2 | Inventaris, tanggal dan FIFO | T1 |
| T3 | Katalog dan gangguan pemasok | T1, T2 |
| T4 | Kasir, resep dan simulasi | T2 |
| T5 | Proyeksi harian | T4 |
| T6 | Misi dan jejak alat | T3, T5 |
| T7 | Explainable Procurement dan kegagalan API | T6 |
| T8 | Perencanaan ulang dan anggaran | T7 |
| T9 | Tinjauan manusia dan versi draf | T8 |
| T10 | Transaksi PO dan pesan | T9 |
| T11 | Pratinjau, PDF dan audit | T10 |
| T12 | Penerimaan parsial atau penuh | T11 |

## Batas tanggung jawab

- Gunakan Laravel 13, PHP 8.4, Eloquent, Inertia React, TypeScript strict, Tailwind CSS v4 dan Vite. SQLite untuk pengembangan lokal dan PostgreSQL untuk target operasional.
- Simpan aturan bisnis murni di app/Domain, akses data di app/Models dan database/migrations, orkestrasi di app/Agent dan adaptor eksternal di app/Integrations. Pakai layanan server yang sama dari API dan controller Inertia. Hindari menduplikasi kalkulasi di UI.
- Validasi input API dan argumen alat dengan Laravel Validator. Hitung ulang harga, jumlah, hak akses dan status di backend. Gunakan kontrak serta kode respons pada TECH.md bagian 5.
- Pertahankan lima rute publik /, /inventory, /suppliers, /orders dan /pos. Gunakan panel untuk jejak, alasan per bahan dan pratinjau. Pertahankan label Data Simulasi, format rupiah id-ID, navigasi keyboard dan pesan kesalahan yang menyebut tindakan pemulihan.

## Aturan yang harus tetap benar

### Sesi dan data

- Gunakan data sintetis. Turunkan workspace aktif dari sesi server untuk setiap query, mutasi, PDF, CSV dan log. Tolak akses lintas sesi. Sesudah reset, hasil misi lama tidak boleh ditulis ke workspace baru.
- Simpan kredensial di sisi server. Gunakan placeholder dalam .env.example. Jangan sertakan token, cookie, kunci atau string koneksi di respons, log alat, dokumen dan fixture.
- Gunakan transaksi untuk perubahan yang saling bergantung. Tambahkan migrasi yang dapat ditinjau untuk perubahan skema. Gunakan database khusus tes untuk pengujian integrasi.

### Stok dan biaya

- Gunakan mL, g, pcs dan rupiah bulat. Konversi pada batas input dan tampilan. Simpan waktu kejadian UTC dan hitung tanggal bisnis dengan Asia/Jakarta.
- Konsumsi batch layak menurut received_at lalu ID. Batas pakai berlaku sampai akhir tanggal dalam WIB. Kunci baris dengan urutan konsisten. Bila satu komponen resep kurang, batalkan seluruh penjualan.
- Untuk proyeksi, hitung konsumsi per hari dan masukkan sisa PO hanya ketika tersedia. Jangan menghitung kembali jumlah yang telah diterima. Nol kebutuhan menghasilkan nol pesanan. Terapkan MOQ dan kelipatan kemasan setelah menghitung kebutuhan bersih.
- Hitung ongkir sekali per pemasok. Tampilkan nilai surplus terpisah agar tidak menambah biaya pembelian dua kali. Angka acuan di FLOW.md hanya untuk fixture dan pengujian.

### Agen AI dan transaksi pembelian

- Gemini memilih alat yang diizinkan. Kode domain menentukan angka dan memeriksa kelayakan. Berikan alasan yang dapat dilacak ke hasil alat. Simpan snapshot per versi untuk Order Slip, rincian bahan dan PDF.
- Batasi perencanaan ulang otomatis dua kali per versi. Catat sumber cuaca, kegagalan dan percobaan ulang. Saat cuaca gagal, gunakan koreksi nol. Saat Gemini gagal, pertahankan masukan tanpa menerbitkan PO.
- Hanya tindakan manusia pada versi aktif dapat memicu eksekusi. Periksa kembali data dan anggaran di dalam transaksi. Draf usang, ditolak, diblokir atau belum disetujui tidak boleh memicu pembelian atau pengiriman.
- Simpan keputusan, PO, item masuk, outbox dan audit secara atomik. Gunakan kunci idempotensi dan batas unik per versi serta pemasok. Hindari panggilan eksternal selama transaksi terkunci. Demo publik hanya memakai outbox simulasi.
- Penerimaan menambah batch sesuai jumlah fisik yang datang. Kunci item PO, periksa sisa dan cegah pengulangan ID penerimaan. Pisahkan status pesan dari status penerimaan.

## Pengujian dan laporan hasil

Periksa composer.json, package.json dan lockfile. Gunakan pemeriksaan lokal berikut.

```powershell
php artisan test
npm.cmd run typecheck
npm.cmd run build
```

Jalankan skrip pemeriksaan tipe, lint dan build yang benar-benar terdaftar bila relevan. Gunakan layanan tiruan untuk Gemini, Open-Meteo dan pengiriman. Uji transaksi serentak pada PostgreSQL terisolasi. Pengujian browser menggunakan Playwright saat tersedia.

| Area yang berubah | Bukti minimum |
|---|---|
| Demo dan data | Dua sesi independen, reset saat misi berjalan, PDF dan audit lintas sesi ditolak |
| Kasir dan inventaris | Batch lewat tanggal dilewati, resep kurang dibatalkan, dua pembeli berebut porsi terakhir |
| Perhitungan | Susu 14 L dengan cuaca simulasi dan 12 L saat cuaca gagal. Uji kedatangan terlambat dan kebutuhan nol. |
| Misi dan approval | Uji revisi, penolakan, data usang, anggaran kurang Rp6.000 dan dua persetujuan bersamaan |
| PO dan penerimaan | Tiga PO total Rp2.006.000. Ulangi pesan gagal dan penerimaan 12 L lalu 2 L tanpa menggandakan stok. |
| UI | Uji ponsel 360 px, batas 1023/1024 px dan desktop 1440 px. Periksa fokus dialog, navigasi dan status gagal. |

Sebelum menyelesaikan tugas, bandingkan perubahan dengan kriteria PRD terkait. Periksa perubahan Git termasuk file baru. Perbarui dokumentasi bila kontrak atau perilaku berubah. Laporkan file yang berubah, pemeriksaan yang benar-benar dijalankan, hasil dan keterbatasan. Bedakan hasil simulasi dari pengujian layanan langsung.

## Aturan formulir data

- Setiap formulir untuk menambah atau mengedit data wajib memiliki halaman dan URL tersendiri yang bisa dimuat ulang. Gunakan tautan biasa atau Inertia Link dari halaman asal.
- Jangan menempatkan formulir input data di pop-up, modal, dialog, drawer atau overlay, termasuk pada ponsel. Aturan ini juga berlaku untuk pencatatan penerimaan dan revisi misi.
- Sediakan judul halaman, tautan kembali, tombol Batal dan tindakan Simpan yang jelas. Jika validasi gagal, pertahankan isian dan tampilkan kesalahan pada halaman. Setelah berhasil atau batal, kembali ke daftar atau halaman asal.
- Dialog hanya untuk pratinjau, informasi, navigasi atau konfirmasi singkat tanpa kolom input. Uji URL, muat ulang, validasi, simpan dan batal pada desktop serta ponsel.
