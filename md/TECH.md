# BeanBack · Spesifikasi teknis web

**Status draf 1.0** · Acuan [PRD BeanBack v0.3](./PRD_BeanBack.md), T1–T12. Dokumen ini memandu implementasi. Versi teknologi, batas layanan dan target performa di bawah adalah rekomendasi awal. Angka performa belum diukur.

## 1. Keputusan arsitektur

Bangun satu aplikasi Laravel dengan lima halaman, satu backend dan satu PostgreSQL. Gunakan modul PHP terpisah untuk stok, perhitungan permintaan, pemilihan pemasok dan persetujuan. Dengan struktur ini, kasir dan agen memakai aturan stok yang sama dan tim dapat menguji kalkulasi tanpa memanggil model.

| Lapisan | Rekomendasi | Alasan |
|---|---|---|
| Runtime | PHP 8.4 dan Laravel 13 | Node.js 26 dan npm 11 digunakan untuk build aset. |
| Web | Inertia 3, React 19, TypeScript dan Vite | Laravel menangani routing, sesi dan controller. |
| UI | Tailwind CSS v4, Radix Dialog dan Tabs, Lucide | Komponen interaktif bisa mengikuti desain Cream Paper dan navigasi keyboard. |
| Data | Laravel Query Builder, SQLite lokal dan PostgreSQL | Transaksi, penguncian baris dan batas unik untuk stok serta PO. |
| AI | Laravel HTTP Client, model Gemini Flash yang mendukung [function calling](https://ai.google.dev/gemini-api/docs/function-calling), Laravel Validator | Model memilih alat yang diizinkan. Server memvalidasi parameter dan menghitung hasil numerik. Pilih ID model yang tersedia melalui konfigurasi. |
| Integrasi | [Open-Meteo](https://open-meteo.com/en/docs), DomPDF, outbox PostgreSQL | Cuaca Bogor, PDF dari rincian PO tersimpan dan simulasi pesan yang dapat diaudit. |
| Pengujian | PHPUnit, PostgreSQL khusus pengujian, Playwright | Pisahkan aturan bisnis, pengujian transaksi serentak dan alur browser. |

Gunakan koneksi PostgreSQL melalui PDO pgsql untuk pengujian transaksi serentak dan operasional. SQLite cukup untuk pratinjau lokal.

## 2. Spesifikasi layar

Semua formulir tambah dan edit data memakai halaman ber-URL sendiri sesuai Lampiran B PRD. Tampilkan validasi pada halaman tanpa modal atau pop-up.

| Rute | Desktop | Ponsel |
|---|---|---|
| /command-center | Formulir misi dan Order Slip dua kolom, strip progres, laci Jejak Agen | Satu kolom, hasil di bawah formulir, rincian bahan dalam panel layar penuh |
| /inventory | Tabel FIFO, filter status, resep dan promo | Kartu batch dengan jumlah, tanggal dan status yang selalu terlihat |
| /suppliers | Kartu pemasok, katalog dan simulasi gangguan | Kartu bertumpuk, katalog dapat dibuka per pemasok |
| /orders | Audit, PDF dan maksimal dua panel PO berdampingan | Satu dialog dengan tab PO dan halaman tersendiri untuk penerimaan per item |
| /pos | Grid menu dan keranjang di samping | Grid dua kolom dengan ringkasan keranjang di bawah |

- Uji lebar 360, 390, 768, 1023, 1024 dan 1440 px. Pada lebar di bawah 1024 px gunakan navigasi ringkas dan satu pratinjau. Mulai 1024 px, pratinjau ketiga menggantikan panel terlama. Dua panel berada dalam satu wadah agar fokus keyboard tidak terjebak di antara dua dialog.
- Target browser pengujian adalah Chrome, Edge, Firefox dan Safari versi stabil, termasuk Chrome Android dan Safari iOS. Hindari gulir horizontal seluruh halaman. Izinkan gulir lokal untuk tabel dan JSON.
- Gunakan Plus Jakarta Sans, IBM Plex Mono untuk angka, format id-ID dan zona Asia/Jakarta. Latar #faf8f0, kartu putih radius 24 px, dialog 32 px. Gunakan #ffdd00 dengan teks hitam untuk menjalankan misi dan #b8402a dengan teks putih untuk menyetujui PO.
- Targetkan kontras teks biasa minimal 4,5:1 dan area sentuh 44 × 44 px. Sediakan fokus terlihat, label formulir, status berbentuk teks, pengumuman progres lewat aria-live dan pengembalian fokus setelah dialog ditutup.
- Setiap layar data memiliki kondisi memuat, kosong, gagal dan berhasil. Tampilkan label Data Simulasi secara persisten. Estimasi desain dari PRD tetap 20 kondisi utama dan 6 halaman formulir pada 2 ukuran serta 5 panel pendukung.

- Komponen Navbar dipakai bersama oleh Blade dan Inertia. Pada layar di bawah 1024 px, menu utama tersedia melalui Buka navigasi. Menu akun memuat Profil, Pengaturan khusus Owner dan Keluar. Logo mengarah ke Dashboard atau Kasir Mini untuk Kasir.
- Gunakan `public/beanback.svg` untuk logo 40 × 40 px di header Blade dan React serta ikon tab. Kartu pemasok dan Order Slip memakai `SupplierArt` yang merujuk katalog yang sama. Ilustrasi menu mengikuti resep.
- Gunakan variabel `--bb-*` di `resources/css/app.css` untuk respons tekan 100 ms, perubahan warna 160 ms, masuk 220 ms dan keluar 140 ms. Kelompok konten halaman masuk selama 250 ms dengan jeda antarkelompok 40 ms. Panel samping bergeser dari kanan selama 500 ms dan keluar selama 220 ms. Pengguna keyboard dan mode pengurangan gerak mendapat perubahan langsung. Jangan menunggu animasi selesai untuk mengembalikan fokus atau menjalankan transaksi. Uji melalui `e2e/motion.spec.ts`.

## 3. Batas modul dan aliran data

| Direktori usulan | Tanggung jawab |
|---|---|
| routes/web.php dan app/Http | Halaman, layout, validasi sesi, kontrak HTTP |
| resources/js/components | Komponen bersama serta tampilan per fitur |
| app/Domain | Fungsi murni FIFO, BOM, proyeksi, MOQ, ongkir, batas anggaran dan transisi status |
| app/Models dan database/migrations | Skema Eloquent, transaksi, query terbatas sesi dan seed sintetis |
| app/Domain/Planner.php | Daftar alat, orkestrasi, batas percobaan dan jejak |
| app/Integrations | Gemini, cuaca, PDF, outbox dan adaptor pengujian |
| tests dan e2e | Data acuan, pengujian domain, integrasi dan browser |

Controller Inertia membaca melalui fungsi layanan yang sama dengan API. Browser hanya mengirim maksud pengguna, misalnya ID menu dan jumlah. Harga, total, kelayakan stok, identitas sesi dan hak eksekusi ditentukan ulang di server.

## 4. Model data minimum

Semua data milik demo terikat pada workspace sesi. Gunakan UUID, foreign key gabungan workspace dan ID, serta waktu kejadian UTC. Simpan tanggal bisnis sebagai DATE dalam WIB. Harga dan total memakai rupiah bulat. Kuantitas memakai mL, g atau pcs bulat. Harga katalog per L atau kg dikonversi secara eksplisit dan nilai baris dibulatkan ke rupiah terdekat satu kali.

| Kelompok tabel | Kolom atau aturan inti |
|---|---|
| sessions, workspaces | Hash token sesi, waktu kedaluwarsa, workspace aktif dan versi reset |
| ingredients, inventory_batches | Satuan dasar, ambang, umur simpan, kode unik, received_at, expiry, remaining ≥ 0 |
| menu_items, recipes, pos_sales, sale_lines, stock_movements | Resep per porsi, kuantitas, referensi transaksi dan batch. Simpan resep yang dipakai saat penjualan. |
| suppliers, catalog_items | Lead time, ongkir, status, bahan, harga, MOQ, ukuran kemasan positif dan versi |
| agent_runs, tool_logs, approvals | Horizon, budget, status, percobaan, input perhitungan, penjelasan, keputusan manusia dan versi draf |
| purchase_orders, incoming_batches | Satu PO per versi misi dan pemasok. Satu baris incoming per item PO. Simpan estimasi tiba serta jumlah dipesan dan diterima. |
| receipts, receipt_lines | ID permintaan unik per workspace, PO, tanggal, kuantitas aktual dan batch yang dihasilkan |
| outbox, audit_logs | Satu pesan logis per PO dan kanal. Simpan status, percobaan serta peristiwa berdasarkan run_id dan po_id. |

Indeks utama mengikuti query FIFO (workspace, bahan, received_at, id), riwayat transaksi berdasarkan waktu, item masuk berdasarkan ETA dan jejak per misi. Hitung sisa dalam perjalanan dari pesanan dikurangi penerimaan. Baris PO tersimpan di snapshot purchase_orders. Setiap versi misi mempunyai UUID agent_runs sendiri dan referensi ke misi sebelumnya.

## 5. Kontrak API internal

Semua jalur di bawah memakai awalan `/api`. Validasi body dan respons alat dengan Laravel Validator. Gunakan `Idempotency-Key` untuk penjualan, simulasi, keputusan, eksekusi, pengiriman ulang dan penerimaan. Pengulangan kunci dengan isi sama mengembalikan hasil semula. Isi berbeda menghasilkan 409.

| Metode dan jalur | Hasil |
|---|---|
| POST /demo/session, POST /demo/reset | Siapkan atau ganti workspace sintetis sesi aktif |
| GET /inventory, POST /ingredients, POST /batches | Stok, filter, penambahan bahan dan batch |
| GET /menu, POST /sales, POST /sales/simulate | Menu beserta BOM, satu penjualan atau sepuluh transaksi simulasi |
| GET atau POST /suppliers, PATCH /suppliers/:id | Daftar, tambah dan ubah ketersediaan |
| POST /suppliers/:id/items, PATCH atau DELETE /catalog/:id, POST /catalog/reset | Kelola dan pulihkan katalog tanpa mengubah PO historis |
| POST /missions, GET /missions/:id | Buat misi, baca progres, jejak dan alasan per bahan |
| POST /missions/:id/step, POST /missions/:id/retry | Lanjutkan satu tahap atau ulangi tahap gagal dari input tersimpan |
| POST /missions/:id/decision | Kirim versi dan pilihan APPROVE, REVISE dengan catatan, atau REJECT. APPROVE menjalankan transaksi pembelian. |
| GET /orders, GET /orders/:id, GET /orders/:id/pdf | Daftar, pratinjau dan PDF dari versi tersimpan |
| POST /orders/:id/receipts, POST /orders/:id/retry-message | Terima sebagian atau penuh, ulangi pesan gagal |
| GET /audit, GET /audit.csv | Riwayat dan ekspor berdasarkan sesi serta filter |

Akses menggunakan cookie sesi Laravel dan token CSRF. Buka halaman utama lalu POST /api/demo/session untuk mendapatkan versi aktif. Sertakan version dari respons terakhir pada setiap mutasi berikutnya. GET /api/missions/{uuid} memberikan snapshot versi termasuk status, trace dan hasil. Gunakan days, budget dan goal untuk POST /api/missions. Panggil step selama status running. Antarmuka Inertia memakai POST /demo dengan operasi domain yang sama. Satu versi misi dibuat untuk setiap revisi. PDF draf ada di /missions/{uuid}/draft/{indeks}/pdf dengan indeks mulai nol.

Contoh permintaan penerimaan untuk satu baris susu 14 L dengan satuan dasar mL.

```json
{
  "version": "<versi workspace aktif>",
  "lines": [
    { "poLineId": 2, "quantity": 12000, "expiresOn": "2027-01-07" }
  ]
}
```

Gunakan lineId numerik dari detail PO. Waktu penerimaan memakai jam server. Hasil yang diharapkan adalah tambahan stok 12.000 mL, sisa 2.000 mL dan status PARTIAL. Respons kesalahan berisi code, message, fieldErrors dan requestId. Gunakan 404 untuk sumber daya sesi lain, 409 untuk konflik versi atau stok, 422 untuk input tidak valid, 429 untuk batas permintaan dan 503 saat layanan penting gagal.

## 6. Agen, perhitungan dan persetujuan

1. Simpan horizon, budget dan versi workspace. Mulai dari QUEUED lalu RUNNING. Klien memanggil step berurutan dan menampilkan hasil setiap tahap. Simpan checkpoint di database agar refresh bisa melanjutkan proses. Gunakan klaim tahap atomik dengan batas waktu supaya dua tab tidak mengerjakan tahap sama. Tutup tab menjeda pemanggilan tahap berikutnya.
2. Sediakan alat baca stok, cuaca, perhitungan kebutuhan, pencarian pemasok, evaluasi MOQ dan pembuatan draf PDF sesuai PRD. Validasi urutan prasyarat di server. Simpan nama alat, input aman, ringkasan hasil, durasi, sumber data dan alasan keputusan yang dapat diperiksa.
3. Hitung rata-rata menu dari tujuh hari lengkap terakhir dalam WIB. Sertakan hari nol transaksi yang tercatat. Gunakan hari lengkap yang tersedia atau profil simulasi berlabel bila kosong. Terapkan faktor harian per menu, konversi BOM dan simulasikan FIFO harian. Stok terlambat tidak boleh menutupi kekurangan masa lalu.
4. Hitung kebutuhan bersih dari akumulasi kekurangan harian. Untuk hasil positif gunakan `ceil(max(kebutuhan, MOQ) / ukuranKemasan) × ukuranKemasan`. Evaluasi kombinasi pemasok yang tersedia dan tepat waktu. Hitung ongkir sekali per pemasok. Pilih total termurah yang memenuhi batas anggaran, lalu surplus terkecil jika seri. Tampilkan risiko limbah terpisah dari biaya.
5. Tampilkan Explainable Procurement per bahan dari snapshot yang sama. Contoh susu adalah 20 + 2 − 6 − 2 = 14 L. Saat cuaca gagal, beri label tanpa koreksi dan hasil 12 L. Jika Gemini gagal, simpan input, tandai FAILED dan tawarkan Coba Lagi. Jangan menampilkan hasil simulasi seolah berasal dari API langsung.
6. Batasi REPLANNING otomatis dua kali per versi. Gunakan BLOCKED untuk rencana tidak layak dan NO_PURCHASE jika kebutuhan nol. Hanya PENDING_APPROVAL dapat ditinjau. Revisi membuat versi baru, penolakan mengakhiri misi. Perubahan data material memerlukan persetujuan baru.

**Batas kewenangan** — Model tidak diberi alat untuk menyetujui, mengirim pesan atau menulis stok. Server membuat permintaan persetujuan. Hanya tindakan manusia yang sah dapat membuka commit_purchase_order dan send_supplier_webhook.

## 7. Transaksi yang wajib konsisten

- **Kasir** — Kunci baris bahan dalam urutan ID yang konsisten, lalu pilih batch layak berdasarkan waktu penerimaan dan ID. Batch berlaku hingga akhir tanggal kedaluwarsa WIB. Jika satu bahan kurang, batalkan seluruh penjualan. Simpan penjualan, pemakaian batch dan audit dalam satu transaksi.
- **Persetujuan** — Kunci misi dan data terkait, validasi ulang versi, harga, stok, ETA, ketersediaan dan budget. Simpan APPROVED, PO, item masuk, outbox dan audit secara atomik. Batasi satu eksekusi per versi. Jangan memanggil layanan luar selama transaksi terkunci.
- **Penerimaan** — Kunci item PO, tolak jumlah negatif atau melebihi sisa dan wajibkan minimal satu jumlah positif. Simpan bukti, batch aktual, sisa incoming dan audit bersama. Status bergerak dari PENDING ke PARTIAL atau RECEIVED.
- **Pesan dan PDF** — Demo publik hanya mencatat SIMULATED. Jika gagal, ulangi pesan yang sama tanpa membuat PO. PDF resmi dibuat dari snapshot PO yang tetap. Perubahan nama atau harga katalog tidak mengubah isi historis.

## 8. Konfigurasi, privasi dan target operasi

| Variabel server | Penggunaan |
|---|---|
| DB_CONNECTION, DB_URL | Koneksi aplikasi dan migrasi terpisah |
| GEMINI_API_KEY, GEMINI_MODEL | Kredensial dan model yang telah diuji |
| DEMO_MODE, WEATHER_MODE | Demo publik dipaksa aktif di deployment publik. Cuaca live atau fixture berlabel. |
| DB_URL di lingkungan testing | Database pengujian terisolasi tanpa akses ke data deployment |

Simpan rahasia di konfigurasi server dan hanya nama variabel di .env.example. Jangan mengekspos kunci melalui VITE_, log alat, PDF atau contoh payload. Gunakan cookie acak HttpOnly, Secure pada HTTPS dan SameSite=Lax. Periksa Origin untuk perubahan data. Batasi akses database ke backend dan gunakan peran runtime dengan hak minimum. Terapkan no-store untuk data sesi, PDF dan audit. Perlakukan catatan pengguna dan teks katalog sebagai data. Amankan ekspor CSV terhadap formula spreadsheet.

Reset mengganti workspace aktif secara atomik. Periksa kembali workspace sebelum menyimpan hasil operasi lama. Usulan awal untuk demo adalah masa sesi 24 jam, satu misi aktif per sesi dan lima misi baru per sepuluh menit per sesi. Gunakan penghitung tersimpan bersama dan batas global sesuai kuota Gemini. Tampilkan waktu coba ulang jika kuota habis.

| Target awal | Cara memeriksa |
|---|---|
| LCP ≤ 2,5 detik, INP ≤ 200 ms, CLS ≤ 0,1 | Pantau persentil ke-75 bila data pengguna cukup. Gunakan pengujian lab seluler sebelum demo. |
| Respons kasir p95 ≤ 1 detik | Uji minimal 50 transaksi sintetis pada deployment uji yang sudah aktif |
| Progres pertama ≤ 2 detik dan misi normal ≤ 30 detik | Ukur 10 misi empat hari, laporkan waktu tiap tahap dan kegagalan API secara terpisah |
| Cuaca gagal dalam batas 3 detik | Uji timeout dan jalur tanpa koreksi. Cache cuaca Bogor selama 30 menit dengan waktu pengambilan terlihat. |

## 9. Verifikasi sebelum rilis

| Referensi PRD | Pengujian minimum |
|---|---|
| T1–T3 | Dua browser terisolasi, reset saat misi berjalan, akses PDF lintas sesi ditolak, katalog berubah dan batch kedaluwarsa tersaring |
| T4–T5 | Dua kasir berebut porsi terakhir, transaksi gagal tanpa mutasi parsial, kebutuhan susu 14 L dan kasus kedatangan terlambat |
| T6–T8 | Jejak enam tahap, cuaca gagal menghasilkan 12 L, Gemini gagal lalu pulih, batas dua perencanaan ulang dan kekurangan budget Rp6.000 |
| T9–T10 | Tolak eksekusi tanpa approval, tolak draf usang, klik ganda menghasilkan tiga PO senilai Rp2.006.000 dengan sisa Rp494.000 |
| T11–T12 | Perbandingan pada 1023 dan 1024 px, PDF dan CSV cocok, penerimaan 12 L lalu 2 L serta pengulangan permintaan tanpa stok ganda |

Jalankan php artisan test, npm.cmd run typecheck dan npm.cmd run build. Gunakan layanan tiruan untuk pengujian otomatis dan PostgreSQL terisolasi untuk konkurensi.
