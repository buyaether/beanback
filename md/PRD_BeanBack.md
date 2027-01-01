# Product Requirements Document (PRD)
## BeanBack — Sistem Pengadaan Bahan untuk Kafe dan Bakery

---

## 1. Informasi Dokumen

| Item | Keterangan |
|---|---|
| Nama Produk | BeanBack |
| Versi Dokumen | 0.4 |
| Tanggal | 30 Desember 2026 |
| Status Dokumen | Draf untuk tinjauan tim |
| Penyusun | Belum ditetapkan |
| Kompetisi | Tech League 2026 · GDG on Campus IPB University |
| Sumber | RINGKASAN_DISKUSI.md dan PRD BeanBack v0.2 |
| Dokumen terkait | [Alur pengguna](./FLOW.md) · [Spesifikasi teknis](./TECH.md) · [Panduan pengembangan](./AGENTS.md) · [Referensi Figma](https://www.figma.com/design/iGerLYrwtLBOoGu9jFXovw/BeanBack) |

---

## 2. Ringkasan Produk

BeanBack membantu pemilik kafe menentukan bahan yang harus dipesan sebelum persediaan habis. Agen AI menggabungkan data penjualan, resep, umur simpan, prakiraan cuaca dan katalog pemasok untuk menyusun draf pesanan pembelian (PO). Pemilik dapat memeriksa asal setiap angka, meminta revisi atau menolak rencana. Sistem menerbitkan PO setelah pemilik menyetujui versi yang ditinjau.

Lima halaman mendukung satu siklus kerja. Kasir Mini mencatat pemakaian bahan. Stok & Batch dan Pemasok menyediakan data operasional. Command Center menampilkan rencana belanja. PO & Audit Log mencatat pembelian dan penerimaan fisik.

---

## 3. Latar Belakang

Pemilik atau manajer operasional kafe kopi specialty dan bakery independen dengan 1–2 cabang dan sekitar 80–250 transaksi per hari perlu memutuskan bahan apa yang dibeli, berapa banyak, kapan dibutuhkan, dan dari siapa. Harga per liter yang rendah bisa membuat total belanja lebih tinggi ketika minimum pembelian melebihi kebutuhan sebelum bahan basi.

Sebagai contoh, kafe membutuhkan 14 L susu. Pemasok dengan harga Rp21.000/L mensyaratkan pembelian 24 L. Pemasok dengan harga Rp24.000/L dapat mengirim tepat 14 L. Setelah ongkir, pilihan kedua lebih murah Rp178.000 untuk pembelian susu saja. Contoh sintetis ini menunjukkan mengapa pemilik perlu melihat biaya total dan jumlah yang berisiko tidak terpakai.

---

## 4. Tujuan Produk

- Mengubah transaksi kasir menjadi informasi stok yang bisa ditelusuri hingga batch.
- Menjelaskan kapan bahan akan kurang dan berapa banyak yang perlu dibeli.
- Membandingkan pilihan pemasok berdasarkan waktu tiba, biaya, ukuran kemasan dan risiko surplus.
- Menjaga keputusan pembelian di tangan manusia serta mencatat setiap tahap sampai penerimaan.

---

## 5. Tujuan Bisnis

| Tujuan | Indikator untuk uji operasional | Bukti yang tersedia dalam MVP |
|---|---|---|
| Mengendalikan biaya belanja | Selisih biaya untuk kebutuhan dan waktu kirim yang sama | Perbandingan total termasuk ongkir |
| Mengurangi risiko bahan terbuang | Jumlah bahan kedaluwarsa per periode | Proyeksi surplus dan tanggal batas pakai |
| Mempercepat penyusunan PO | Waktu dari permintaan sampai draf siap ditinjau | Durasi tiap tahap misi |
| Mencegah pembelian tanpa otorisasi | Jumlah PO tanpa persetujuan yang valid | Target nol pada seluruh skenario uji |

Keberhasilan MVP diukur dari satu siklus penjualan sampai penerimaan barang yang dapat diuji ulang. Pada skenario acuan, biaya harus cocok sampai rupiah terakhir, tidak ada pembelian tanpa persetujuan dan semua perubahan stok dapat ditelusuri. Penghematan aktual dan penurunan limbah di toko nyata belum diukur.

---

## 6. Scope

### In Scope

- Demo publik satu lokasi dengan sesi terisolasi, data sintetis dan Reset Demo.
- Lima halaman operasional, dashboard serta akses akun dan tim sesuai tambahan versi 0.4.
- Proyeksi harian, perencanaan ulang, penjelasan per bahan dan persetujuan manusia.
- PDF per pemasok, simulasi pesan, penerimaan parsial atau penuh dan ekspor audit CSV.

### Out of Scope

- Pengelolaan beberapa cabang.
- POS lengkap dengan pajak, QRIS, pengelolaan meja atau split bill.
- Pengiriman pesanan ke pemasok nyata dalam demo publik. Impor CSV belum menjadi syarat kelulusan MVP.

---

## 7. Stakeholder

| Stakeholder | Tanggung Jawab |
|---|---|
| Pemilik atau manajer operasional | Menentukan anggaran, memeriksa rekomendasi, menyetujui pembelian dan mengonfirmasi penerimaan. |
| Operator kasir | Mencatat penjualan dan menindaklanjuti peringatan stok bersama manajer. |
| Pemasok | Menjadi sumber informasi harga dan ketersediaan. Dalam demo, tim memakai katalog sintetis. |
| Tim pengembang dan penguji | Menjaga ketepatan perhitungan, isolasi data, integrasi dan bukti pengujian. |
| Juri dan pengunjung | Menguji alur demo melalui tautan publik tanpa akun. |

---

## 8. User Persona

### Persona utama — Pemilik atau manajer operasional

| Atribut | Deskripsi |
|---|---|
| Nama | Rani, persona ilustratif |
| Konteks | Mengelola kafe independen dengan bakery harian dan sekitar 80–250 transaksi per hari. |
| Tujuan | Menjaga bahan tetap tersedia tanpa menghabiskan anggaran untuk stok yang berisiko basi. |
| Perilaku | Memeriksa stok sebelum memesan, membandingkan pemasok dan mencocokkan kiriman dengan PO. |
| Titik Frustrasi | Harga per satuan sulit dibandingkan ketika minimum pesanan, ongkir dan waktu tiba berbeda. |
| Kebutuhan | Dapat memeriksa alasan pembelian, mengubah rencana dan memutuskan kapan PO diterbitkan. |

Operator kasir dan pengunjung menggambarkan aktivitas pendukung. Demo memakai satu pengambil keputusan dan tidak memerlukan akun terpisah untuk tiap aktivitas.

---

## 9. User Journey

### Alur Utama — Pengadaan dari penjualan sampai penerimaan

1. **Kasir Mini** mencatat pesanan. Resep mengubah penjualan menjadi pemakaian bahan. Saat ambang minimum tercapai, pengguna mengikuti tautan ke Command Center.
2. **Stok & Batch** memperlihatkan jumlah dan umur setiap batch. Pengguna bisa mencatat stok awal secara manual. **Pemasok** menyediakan katalog serta simulasi gangguan.
3. **Command Center** menerima horizon dan anggaran. Agen membaca stok, cuaca dan katalog, memperkirakan permintaan, membandingkan opsi lalu menyiapkan draf pesanan pembelian (PO).
4. **Order Slip** memberi tiga pilihan. Revisi kembali ke perencanaan dengan catatan. Tolak mengakhiri misi. Hanya persetujuan manusia yang membuka eksekusi.
5. **PO & Audit Log** menampilkan bukti pembelian dan status pengiriman pesan. Pengguna mencatat jumlah aktual per item setiap kali barang tiba. Hanya jumlah yang diterima masuk ke stok kasir. Sisa PO tetap dalam perjalanan.

### Apa yang terlihat saat agen bekerja

Di layar utama, kolom kiri berisi Misi Pengadaan dan kolom kanan berganti dari daftar progres ke Order Slip. Satu baris status membuka laci Lihat Jejak Agen. Tampilkan alat, masukan, hasil dan alasan keputusan yang bisa diperiksa. Perencanaan ulang muncul pada tahap yang terdampak.

| Tahap | Alat | Hasil untuk pengguna |
|---|---|---|
| 1. Periksa stok | get_inventory_batches | Batch dan jumlah per bahan |
| 2. Periksa cuaca | get_weather_forecast | Prakiraan Bogor dari Open-Meteo |
| 3. Hitung permintaan | calculate_menu_demand | Kebutuhan menu dan bahan selama horizon |
| 4. Cari pasokan | search_suppliers | Kandidat, harga, ketersediaan dan waktu kirim |
| 5. Bandingkan opsi | evaluate_moq_and_waste | Jumlah setelah pembulatan kemasan, ongkir, surplus dan alasan memilih ulang |
| 6. Siapkan draf | generate_draft_po_pdf | Draf per pemasok untuk ditinjau |

create_approval_request membuka permintaan persetujuan setelah draf siap. Backend memeriksa status APPROVED sebelum commit_purchase_order maupun send_supplier_webhook. Model tidak dapat memberi persetujuan. Pisahkan status misi, pengiriman pesan dan penerimaan barang agar pesan terkirim tidak menambah persediaan.

### Alur Pendukung

| Kondisi | Langkah pengguna dan hasil |
|---|---|
| Draf melebihi budget atau pemasok tidak layak | Tinjau selisih atau kekurangan, ubah parameter, lalu hitung ulang. Tidak ada eksekusi sebagian secara otomatis. |
| Draf kedaluwarsa karena data berubah | Bandingkan angka lama dan baru, lalu setujui versi terbaru atau tolak. |
| Layanan gagal | Cuaca memakai koreksi nol dengan peringatan. Untuk Gemini ulangi misi. Untuk pesan ulangi pengiriman dari detail PO. |
| Barang datang bertahap | Menunggu → Diterima Sebagian → Diterima. Bila seluruh item datang bersamaan, langsung Diterima. |
| Sesi demo direset | Batalkan hasil proses lama untuk sesi itu. Data sesi lain tetap utuh. |

---

## 10. Functional Requirements

Setiap ID FR dipasangkan dengan satu cerita Ralph. Semua cerita termasuk MVP dan diberi prioritas High. Urutan pengerjaan mengikuti dependensi di bagian 19. Setiap butir bernomor pada kolom terakhir diuji secara terpisah.

### Modul Demo publik

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-DEM-01 | T1 · Siapkan demo publik BeanBack | Buka workspace sintetis yang terpisah untuk setiap pengunjung. | Pengunjung | High | 1. Kelima rute dapat dibuka tanpa login dan menampilkan Data Simulasi. Navigasi atas berubah menjadi menu ringkas di ponsel.<br>2. Reset Demo meminta konfirmasi. Batal mempertahankan perubahan. Konfirmasi memulihkan data awal dan menghapus transaksi demo terkait.<br>3. Setiap sesi anonim memiliki data sintetis sendiri. Dari sesi B, akses langsung ke data, PDF dan audit sesi A ditolak. Reset A tidak mengubah B dan hasil misi lama tidak masuk kembali setelah reset.<br>4. Sediakan pengujian lokal tanpa jaringan di tests/Feature dan tests/Unit untuk setiap cerita. Gunakan data sintetis dan simulasi layanan eksternal dalam pengujian. |

### Modul Stok & Batch

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-STK-01 | T2 · Kelola bahan dan batch FIFO | Catat jumlah, tanggal dan kelayakan bahan per batch. | Manajer | High | 1. Di /inventory, + Tambah Bahan / Batch menyimpan bahan, jumlah positif, satuan L/kg/pcs, kode batch unik otomatis dan tanggal kedaluwarsa atau tanggal sangrai. Data tetap ada setelah muat ulang.<br>2. Filter status, daftar batch, resep (BOM) dan promo tersedia. Jika hanya #FM-04 dan #BC-11 berstatus Hampir Basi, banner menghitung dua batch kritis.<br>3. Simpan ambang stok, batas Hampir Basi dan umur simpan per bahan. Jika hanya ada tanggal sangrai, hitung batas pakai dari umur simpan. Tolak data tanpa dasar tanggal yang valid. Batch lewat batas tidak termasuk stok layak. |

### Modul Pemasok

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-SUP-01 | T3 · Kelola pemasok dan katalog | Kelola harga, syarat pembelian dan ketersediaan pemasok. | Manajer | High | 1. Di /suppliers, + Tambah Pemasok menyimpan nama, kategori, kota, waktu pengiriman dan ongkir. Jumlah mitra mengikuti data tersimpan.<br>2. + Tambah Item Katalog menghubungkan bahan ke harga per satuan, minimum pembelian (MOQ) dan kelipatan kemasan. Setelah tambah, edit atau hapus, search_suppliers membaca hasil terbaru.<br>3. Stok Habis / Slot Penuh mengeluarkan opsi terkait dari kandidat yang tersedia. Reset katalog memulihkan skenario awal. |

### Modul Kasir Mini

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-POS-01 | T4 · Catat penjualan dan pemakaian bahan | Ubah penjualan menjadi pemakaian bahan berdasarkan resep. | Operator kasir | High | 1. Di /pos, enam menu dan dua promo Paket Pagi Hujan serta Paket Sore Hangat dapat dipilih. Catat Pesanan menyimpan transaksi dan memotong seluruh komponen sesuai jumlah dan resep.<br>2. Uji FIFO dengan dua batch layak pakai 1 L dan 2 L. Pemakaian 1,5 L menyisakan 0 L dan 1,5 L. Saat stok mencapai ambang minimum, peringatan membuka halaman misi.<br>3. Simulasi 10 Transaksi menghasilkan sepuluh catatan pada data awal yang cukup. Selisih stok sama dengan total konsumsi resep.<br>4. Konversi 250 mL menjadi 0,25 L dan 50 g menjadi 0,05 kg. Lewati batch kedaluwarsa. Bila satu bahan kurang, batalkan seluruh penjualan tanpa mengurangi bahan lain.<br>5. Dua transaksi bersamaan yang memperebutkan porsi terakhir hanya boleh menghasilkan satu penjualan. Stok tidak pernah negatif. |

### Modul Command Center

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-MIS-01 | T5 · Hitung proyeksi kebutuhan harian | Proyeksikan konsumsi harian dan kekurangan pada tanggal kebutuhan. | Sistem | High | 1. Gunakan rata-rata penjualan per menu dari tujuh hari lengkap terakhir, faktor cuaca per hari dan BOM. Tampilkan periode dan sumber data. Bila riwayat kosong, gunakan profil simulasi berlabel.<br>2. Simulasikan FIFO per hari dengan stok layak dan sisa PO yang tiba sebelum konsumsi. Kedatangan terlambat tidak menutup kekurangan hari sebelumnya. Batch yang sudah diterima tidak dihitung lagi sebagai barang masuk.<br>3. Uji empat hari dengan rata-rata 20 menu/hari, 250 mL susu/menu, koreksi +10% tiap hari, stok 6 L dan kedatangan 2 L sebelum hari pertama. Hasil kebutuhan bersih 14 L. |
| FR-MIS-02 | T6 · Jalankan misi dan tampilkan jejak agen | Jalankan misi dari satu instruksi dan tampilkan progresnya. | Manajer dan agen | High | 1. Di /, pengguna mengisi horizon dan anggaran lalu menekan Jalankan Misi Pengadaan. Kolom Order Slip menampilkan progres selama pemrosesan.<br>2. Lihat Jejak Agen membuka enam tahap beserta hasil pemanggilan alat, termasuk prakiraan Bogor dari Open-Meteo dan kebutuhan per bahan. Angka bersumber dari hasil alat yang dapat diperiksa.<br>3. Agen menghasilkan draf per pemasok. Dalam contoh empat hari dengan kebutuhan bersih pada tabel uji PRD, total tiga draf termasuk ongkir Rp2.006.000 dan sisa Rp494.000 dari Rp2.500.000. |
| FR-MIS-03 | T7 · Tampilkan Explainable Procurement dan tangani kegagalan API | Jelaskan kontribusi setiap sumber data dan pulihkan kegagalan layanan. | Manajer dan agen | High | 1. Dari setiap bahan di Order Slip, buka Mengapa jumlah ini? Tampilkan kebutuhan dasar, koreksi cuaca, stok terpakai, barang masuk terpakai, kebutuhan bersih, pembulatan MOQ dan kemasan, biaya dan alasan pemilihan pemasok. Gunakan hasil alat pada versi draf yang sama.<br>2. Pada contoh susu tampilkan 20 + 2 − 6 − 2 = 14 L. Saat Open-Meteo gagal, tampilkan peringatan dan hitung tanpa koreksi menjadi 12 L. Bedakan cuaca langsung, simulasi dan tidak tersedia.<br>3. Jika Gemini gagal, hentikan misi tanpa PO. Pertahankan input dan catatan untuk Coba Lagi. Rekam kegagalan dan percobaan ulang di jejak agen. |
| FR-MIS-04 | T8 · Hitung ulang saat ada kendala pasokan | Cari alternatif yang memenuhi batas waktu dan anggaran. | Agen dan sistem | High | 1. Untuk kebutuhan susu 14 L pada contoh PRD, agen membandingkan A Rp529.000 dan B Rp351.000, menampilkan selisih Rp178.000 dan surplus A 10 L.<br>2. Saat B tidak tersedia, agen mencatat REPLANNING, alasan dan hasil pencarian ulang. Draf baru tidak memilih B selama gangguan aktif.<br>3. Jika rencana termurah Rp2.006.000 dan anggaran Rp2.000.000, tampilkan kekurangan Rp6.000 dan blokir persetujuan di backend. Jika semua pemasok kosong atau terlambat, tampilkan bahan dan jumlah yang belum terpenuhi.<br>4. Hentikan setelah maksimal dua perencanaan ulang otomatis per versi misi. Pengguna dapat mengubah horizon, anggaran atau pemasok dan menghitung ulang. Jika seluruh kebutuhan nol, selesaikan tanpa PO. |

### Modul Persetujuan dan eksekusi

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-HITL-01 | T9 · Tinjau, revisi atau tolak misi | Minta keputusan manusia atas versi draf yang sedang ditinjau. | Manajer | High | 1. Order Slip menampilkan bahan, kuantitas, pemasok, ongkir, subtotal, total dan sisa anggaran sebelum keputusan. Draf PDF dapat dibuat tanpa mencatat stok masuk.<br>2. Revisi dengan Catatan mengirim catatan ke agen dan mengembalikan hasil ke tahap tinjau. Tolak Misi mengakhiri misi tanpa PO resmi, stok masuk atau pengiriman.<br>3. Uji pemanggilan langsung commit_purchase_order dan send_supplier_webhook sebelum persetujuan. Backend menolak keduanya tanpa efek permanen pada pembelian.<br>4. Persetujuan terikat ke sesi, misi dan versi draf. Setelah revisi atau perubahan harga, stok, ketersediaan, waktu kirim atau anggaran yang memengaruhi hasil, tolak versi lama, tampilkan perubahan dan minta tinjauan ulang. |
| FR-HITL-02 | T10 · Eksekusi PO dan catat hasil pengiriman | Terbitkan PO dan catat pesan secara atomik setelah persetujuan. | Manajer dan sistem | High | 1. Setujui & Eksekusi mencatat persetujuan manusia. Pada contoh utama, backend membuat tiga PO resmi beserta PDF dan baris incoming_batches untuk lima item. Stok siap pakai belum berubah.<br>2. Audit menghubungkan misi, keputusan, PO dan status pesan. Pengiriman Telegram hanya tersedia di luar demo publik.<br>3. Periksa ulang versi dan batas anggaran saat menyimpan. Dua permintaan persetujuan serentak atau pengulangan setelah timeout menghasilkan ID PO yang sama, satu set item masuk dan satu pesan per PO. Jika penyimpanan gagal, batalkan seluruh set.<br>4. Demo publik hanya menggunakan outbox simulasi tanpa pengiriman eksternal. Jika pengiriman gagal, tampilkan Gagal dan Coba Kirim Lagi. Mengulang pesan yang gagal tidak membuat ulang PO, stok masuk atau pesan yang telah berhasil. Catat setiap percobaan. |

### Modul PO & Audit Log

| ID | Nama Requirement | Deskripsi | Actor | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| FR-PO-01 | T11 · Bandingkan PO dan periksa audit | Bandingkan dokumen pembelian dan telusuri aktivitas. | Manajer | High | 1. Di /orders, setiap baris menyediakan Pratinjau dan Unduh PDF tanpa tombol payload. Isi PDF sesuai item dan total PO. Detail Teknis Webhook menampilkan satu contoh JSON saat dibuka di pratinjau.<br>2. Pada lebar 1024 px, membuka A, B lalu C menyisakan B dan C dengan kontrol tutup terpisah. Pada 1023 px hanya satu modal dengan tab pemilih PO.<br>3. Ekspor Audit CSV memuat peristiwa dari misi contoh yang sesuai dengan riwayat di layar. |
| FR-PO-02 | T12 · Terima barang secara parsial atau penuh | Pisahkan kuantitas yang datang dari sisa pesanan. | Manajer | High | 1. Konfirmasi Barang Diterima untuk PO Dairy Lokal B mengubah dua item masuk menjadi batch tersedia. Stok Fresh Milk bertambah 14 L dan Oat Milk 6 L. Dua PO lain tetap menunggu.<br>2. Setelah muat ulang, batch terlihat di /inventory, penerimaan tercatat di audit dan kasir dapat menggunakan stok tersebut sesuai FIFO.<br>3. Pada PO baru, terima 12 dari 14 L susu dan seluruh 6 L oat. Status PO menjadi Diterima Sebagian, hanya 2 L susu tersisa dalam perjalanan. Terima 2 L berikutnya untuk menutup PO.<br>4. Simpan jumlah aktual, tanggal penerimaan dan tanggal batch per item. Wajib ada minimal satu jumlah positif. Tolak jumlah negatif atau melebihi sisa. Pengulangan ID penerimaan tidak menambah stok. Audit mencatat jumlah diterima dan sisa per item. |

---

## 11. Non Functional Requirements

| Kategori | Ketentuan |
|---|---|
| Keamanan | Backend memvalidasi sesi, versi dan keputusan. Rahasia API tidak boleh muncul di browser, log alat atau ekspor. |
| Privasi | Seluruh data demo sintetis. Reset satu sesi tidak memengaruhi sesi lain. |
| Keandalan | Permintaan berulang tidak menggandakan transaksi. Progres misi dapat dilanjutkan setelah halaman dimuat ulang. |
| Aksesibilitas | Target kontras teks biasa 4,5:1, area sentuh 44 × 44 px, navigasi keyboard dan fokus dialog terlihat. |
| Responsivitas | Uji 360, 390, 768, 1023, 1024 dan 1440 px. Hindari gulir horizontal seluruh halaman. |
| Kinerja web | Target awal LCP ≤ 2,5 detik, INP ≤ 200 ms dan CLS ≤ 0,1 pada persentil ke-75. |
| Kinerja operasional | Target awal kasir p95 ≤ 1 detik, progres pertama ≤ 2 detik dan misi normal ≤ 30 detik. |
| Auditabilitas | Telusuri versi draf, keputusan, item PO, pesan dan penerimaan berdasarkan sesi dan misi. |

Target kinerja belum diukur. Metode pengujian tercantum di [TECH.md](./TECH.md).

---

## 12. Business Rules

| # | Aturan Bisnis |
|---|---|
| BR-01 | Dahulukan batch layak yang diterima lebih awal (FIFO). Jika waktu sama, gunakan ID untuk menentukan urutan. |
| BR-02 | Bila satu komponen resep tidak cukup, batalkan seluruh transaksi kasir. Stok tidak boleh negatif. |
| BR-03 | Hitung kebutuhan per hari. Barang yang datang terlambat tidak menutup kekurangan pada hari sebelumnya. |
| BR-04 | Jika kebutuhan nol, lewati pembelian. Jika positif, bulatkan nilai terbesar antara kebutuhan dan MOQ ke kelipatan kemasan berikutnya yang memenuhi syarat. |
| BR-05 | Kenakan ongkir sekali per pemasok. Nilai surplus sudah termasuk dalam pembelian. |
| BR-06 | Blokir eksekusi jika total melampaui anggaran atau bahan tidak dapat tiba tepat waktu. |
| BR-07 | Izinkan maksimal dua perencanaan ulang otomatis per versi. Perubahan material memerlukan tinjauan baru. |
| BR-08 | Persetujuan hanya berlaku untuk sesi, misi dan versi draf terkait. Hanya satu set PO dapat diterbitkan per versi. |
| BR-09 | Jumlah dalam perjalanan sama dengan pesanan dikurangi penerimaan. Persediaan fisik baru bertambah saat barang diterima. |
| BR-10 | Status pesan terpisah dari penerimaan. Percobaan ulang pengiriman tidak mengubah PO atau stok. |

### Contoh perhitungan Explainable Procurement

Pengguna memilih **Mengapa jumlah ini?** pada baris bahan di Order Slip. Panel menjawab dua pertanyaan secara terpisah. Berapa yang dibutuhkan? Berapa yang harus dipesan setelah aturan pemasok diterapkan? Simpan rincian per versi agar angka tidak berubah saat cuaca diperbarui. Jejak Agen tetap tersedia untuk pemeriksaan teknis.

| Komponen Fresh Milk | Dasar perhitungan simulasi | Hasil |
|---|---|---:|
| Permintaan dasar | 20 porsi/hari × 4 hari × 0,25 L | 20 L |
| Koreksi cuaca | Tambahan 10% dari permintaan dasar | +2 L |
| Stok yang dapat dipakai | Batch layak pada hari konsumsi | −6 L |
| Sisa PO yang tiba tepat waktu | Tersedia sebelum konsumsi hari pertama | −2 L |
| **Kebutuhan bersih** | **20 + 2 − 6 − 2** | **14 L** |
| Pesanan ke B | MOQ 6 L, kelipatan 1 L | 14 L |

Contoh harian memakai 5,5 L per hari. Dari 8 L tersedia pada hari pertama, tersisa 2,5 L. Kekurangan per hari berturut-turut 0, 3, 5,5 dan 5,5 L. Cantumkan hari kedua sebagai batas kedatangan pertama. Bila pemasok tidak dapat memenuhinya, jalankan T8. Untuk kebutuhan positif, bulatkan nilai terbesar antara kebutuhan dan MOQ ke atas ke kelipatan kemasan. Untuk kebutuhan nol, jangan memesan.

**Asumsi awal yang dapat dikalibrasi** — Pakai tujuh hari penuh terakhir dalam WIB, termasuk hari tanpa penjualan yang tercatat. Bila riwayat kurang dari tujuh hari, gunakan hari lengkap yang tersedia dan tampilkan jumlahnya. Faktor cuaca ditetapkan per menu dan kondisi pada data simulasi. Angka +10% hanya untuk pengujian. Jika tidak ada faktor atau prakiraan, gunakan 0% dan beri label. Ambang minimum memicu pemberitahuan tanpa otomatis menambah kuantitas. Batas pakai berlaku sampai akhir tanggal yang tertera dalam WIB. Maksimal dua percobaan perencanaan ulang otomatis merupakan asumsi desain MVP.

---

## 13. Data Requirements

| Entitas | Data minimum | Kegunaan |
|---|---|---|
| Sesi demo | Identitas anonim, workspace aktif, masa berlaku, versi reset | Isolasi data dan pemulihan |
| Bahan dan batch | Satuan, ambang, tanggal terima, batas pakai, jumlah tersisa | FIFO dan peringatan |
| Menu, resep dan penjualan | Porsi, komponen per porsi, waktu, alokasi batch | Konsumsi dan proyeksi |
| Pemasok dan katalog | Harga, MOQ, kemasan, ongkir, ketersediaan, waktu kirim | Seleksi pemasok |
| Misi dan draf | Horizon, budget, sumber cuaca, hasil alat, versi, catatan dan keputusan | Penjelasan serta persetujuan |
| PO dan penerimaan | Pemasok, item, harga saat disetujui, estimasi tiba, jumlah aktual, referensi batch | Rekonsiliasi barang |
| Pesan dan audit | ID misi, ID PO, status, percobaan, waktu dan hasil | Penelusuran serta ekspor |

Simpan kuantitas dalam mL, g atau pcs dan biaya dalam rupiah bulat. Gunakan WIB untuk tanggal bisnis dan UTC untuk waktu kejadian.

---

## 14. Catatan Klarifikasi (Needs Clarification)

| Hal yang perlu divalidasi | Asumsi kerja MVP | Dampak keputusan |
|---|---|---|
| Apakah cuaca memengaruhi semua menu dengan cara yang sama? | Gunakan faktor per menu dan kondisi. Angka +10% hanya untuk contoh sintetis. | Mengubah proyeksi dan jumlah pembelian. |
| Berapa batas hampir basi dan umur simpan setelah sangrai? | Gunakan parameter per bahan dari data simulasi. | Menentukan batch layak serta peringatan. |
| Berapa lama data pengunjung dipertahankan? | Usulan awal 24 jam per sesi sesuai TECH.md. | Menentukan kapan demo perlu dimulai ulang. |

---

## 15. Future Enhancement

- Impor CSV untuk bahan dan rekap penjualan dari kasir lain.
- Pemisahan stok, anggaran dan laporan per cabang.
- Koreksi stok dengan alasan kerusakan atau pembatalan transaksi.
- Integrasi pengiriman pemasok nyata di lingkungan operasional terpisah dari demo publik.

---

## 16. Risiko

| Risiko | Dampak | Mitigasi dan bukti uji |
|---|---|---|
| Cuaca atau Gemini tidak tersedia | Rencana berubah atau berhenti | Uji koreksi nol untuk cuaca dan pemulihan misi untuk Gemini. |
| Harga berubah saat draf terbuka | PO berbeda dari yang dilihat pengguna | Tolak versi lama dan tampilkan perbedaan untuk ditinjau ulang. |
| Dua tab mengirim permintaan bersamaan | Stok negatif atau PO ganda | Uji porsi terakhir, klik ganda dan pengulangan ID penerimaan. |
| Barang datang bertahap | Proyeksi menghitung pasokan dua kali | Uji penerimaan 12 L lalu 2 L dan periksa sisa setelah setiap transaksi. |
| Reset saat agen bekerja | Hasil misi lama masuk ke sesi baru | Uji dua sesi dan abaikan hasil dari workspace lama. |

---

## 17. Keputusan Requirement

| Keputusan | Alasan |
|---|---|
| Lima halaman dengan panel rincian | Pengguna dapat memeriksa perhitungan tanpa kehilangan konteks draf. |
| Satu pemilik keputusan | Menjaga alur persetujuan jelas untuk demo satu lokasi. |
| Kalkulasi dilakukan oleh kode domain | Biaya dan kebutuhan dapat diuji ulang dengan input yang sama. |
| Outbox simulasi untuk publik | Pengunjung dapat memeriksa jejak pesan tanpa menghubungi pemasok nyata. |

---

## 18. Kesimpulan

MVP siap didemonstrasikan ketika pengguna dapat menelusuri satu transaksi hingga perubahan stok, memahami rekomendasi pembelian, menyetujui tiga PO sesuai anggaran dan mencocokkan penerimaan fisik dengan audit. Penolakan dan gangguan layanan harus dapat diuji tanpa menerbitkan pesanan yang tidak sah.

---

## 19. Rencana Phasing (Release Roadmap)

| Tahap | Cerita dan prasyarat langsung | Hasil yang perlu ditunjukkan |
|---|---|---|
| 1. Fondasi dan persediaan | T1 tanpa prasyarat, T2 setelah T1, T3 setelah T1 dan T2, T4 setelah T2 | Dua sesi terisolasi, katalog aktif, penjualan memotong batch secara benar. |
| 2. Perencanaan agen | T5 setelah T4, T6 setelah T3 dan T5, T7 setelah T6, T8 setelah T7 | Kebutuhan 14 L dapat dijelaskan. Rencana tidak layak diblokir. |
| 3. Persetujuan dan penerimaan | T9 setelah T8, T10 setelah T9, T11 setelah T10, T12 setelah T11 | PO resmi, PDF, audit dan penerimaan parsial dapat diuji dari awal sampai akhir. |

Ketiga tahap merupakan bagian dari MVP. Urutan ini menjelaskan dependensi pekerjaan dan tidak menetapkan tanggal rilis baru.

---

## 20. Riwayat Revisi PRD

| Versi | Perubahan |
|---|---|
| 0.1 | Cakupan awal lima halaman dan sepuluh cerita pengguna. |
| 0.2 | Menambahkan lima kebutuhan kritis, dua kebutuhan penting dan Explainable Procurement. Total 12 cerita dengan 43 kriteria penerimaan. |
| 0.3 | Menyusun ulang dokumen berdasarkan modul, menambahkan ID FR, persona ilustratif, indikator bisnis, risiko dan tahapan. Cakupan 12 cerita tetap sama. |

---

## 21. Audit Kesesuaian PRD dan Implementasi

| Area | Status saat penyusunan v0.3 |
|---|---|
| Kebutuhan produk | 12 ID FR dipetakan ke T1–T12. Lihat bagian 10. |
| Desain dan alur | Rujukan tertulis tersedia di FLOW.md dan TECH.md. Uji browser tersedia di e2e/design.spec.ts. |
| Implementasi | Laravel menyimpan data operasional di SQLite atau PostgreSQL. Integrasi Gemini memerlukan kunci serta ID model. Pengiriman demo menggunakan outbox simulasi. |
| Bukti yang perlu dikumpulkan | Hasil uji per kriteria, tangkapan layar, PDF, audit dan pengukuran kinerja. |

---

## Lampiran A. Data uji dan pemeriksaan biaya

Gunakan horizon empat hari dan anggaran Rp2.500.000. Untuk menguji kalkulator secara terpisah, masukkan kebutuhan bersih pada tabel sebagai input tetap. Angka ini belum membuktikan bahwa model permintaan dapat menurunkannya dari riwayat penjualan.

| Pemasok | Rincian barang | Ongkir | Total PO |
|---|---|---:|---:|
| Dairy Lokal B | Fresh Milk 14 L × Rp24.000 + Oat Milk 6 L × Rp43.000 | Rp15.000 | Rp609.000 |
| Roastery Bogor C | Espresso Beans 3 kg × Rp230.000 | Rp15.000 | Rp705.000 |
| Artisan Bakery D | Butter Croissant 24 × Rp16.000 + Pain au Chocolat 16 × Rp18.000 | Rp20.000 | Rp692.000 |
| **Total** | **Barang Rp1.956.000** | **Rp50.000** | **Rp2.006.000** |

**Sisa anggaran Rp494.000.** Kenakan ongkir sekali per PO pada contoh ini.

**Uji terpisah untuk Fresh Milk saja.** Grosir A mensyaratkan 24 L × Rp21.000 ditambah Rp25.000. Lokal B mensyaratkan minimal 6 L dan dapat memasok 14 L × Rp24.000 ditambah Rp15.000. Selisih Rp529.000 − Rp351.000 = Rp178.000. Surplus A sebesar 10 L bernilai Rp210.000 sudah termasuk biaya pembelian. Jangan menambahkannya lagi. Surplus hanya menjadi limbah jika tidak terpakai sebelum kedaluwarsa. Saat Oat Milk juga dibeli dari B, perbandingan seluruh keranjang perlu menghitung ulang ongkir.

---

## Lampiran B. Antarmuka dan estimasi desain

- Navigasi atas tanpa sidebar. Gunakan Cream Paper #faf8f0, kartu putih radius 24 px, modal 32 px, garis #e5e7eb dan peringatan #f5d5cf. Label status tetap terbaca tanpa bergantung pada warna.
- Marigold #ffdd00 dengan teks hitam khusus Jalankan Misi Pengadaan. Terracotta #d8573f khusus Setujui & Eksekusi. Opsi dari ringkasan untuk teks putih adalah #b8402a. Periksa kontras sebelum rilis.
- Plus Jakarta Sans atau Manrope untuk teks, IBM Plex Mono dengan angka tabular untuk rupiah, kode batch dan JSON. Gunakan BeanBack di UI, PDF dan ekspor.
- Stack revisi menggunakan Laravel 13, Eloquent, Inertia React, TypeScript dan Tailwind CSS v4. Database lokal memakai SQLite dengan PostgreSQL sebagai target operasional.
- Data utama mencakup bahan dan batch, menu dan resep, pemasok dan katalog, misi dan log alat, persetujuan, PO dan item masuk, antrean pesan, audit dan transaksi kasir.

### Estimasi halaman dan frame Figma

**Enam halaman utama termasuk dashboard, enam formulir operasional, tujuh halaman akun dan tim serta lima panel pendukung.**

| Halaman | Rute | Kondisi tampilan yang perlu digambar | Frame per ukuran |
|---|---|---|---:|
| Command Center | /command-center | Awal, proses, perencanaan ulang, tinjau draf, rencana terblokir, gagal, selesai | 7 |
| Stok & Batch | /inventory | Normal, kritis, kedaluwarsa | 3 |
| Pemasok | /suppliers | Katalog aktif, gangguan pasokan | 2 |
| PO & Audit Log | /orders | Menunggu, pesan gagal, diterima sebagian, diterima penuh, audit | 5 |
| Kasir Mini | /pos | Keranjang kosong, siap dicatat, bahan kurang | 3 |
| **Total** | | | **20** |

### Halaman formulir

| Halaman induk | Formulir | URL |
|---|---|---|
| Pemasok | Tambah Pemasok | /suppliers/create |
| Pemasok | Tambah Item Katalog | /suppliers/{supplier}/catalog/create |
| Pemasok | Edit Item Katalog | /suppliers/{supplier}/catalog/{item}/edit |
| Stok & Batch | Tambah Bahan / Batch | /inventory/create |
| PO & Audit Log | Konfirmasi Barang Diterima | /orders/{order}/receipts/create |
| Command Center | Revisi dengan Catatan | /missions/revise |

Formulir mempunyai halaman sendiri pada desktop dan ponsel. Validasi tampil pada halaman yang sama. Simpan dan Batal mengembalikan pengguna ke halaman induk. Lima panel pendukung mencakup konfirmasi Reset Demo, navigasi ponsel, Jejak Agen, Mengapa jumlah ini? dan pratinjau PO. Estimasi desain untuk 20 kondisi utama dan 6 halaman formulir pada dua ukuran layar adalah 52 frame.

---

## Lampiran C. Uji demo dan kesiapan lomba

| Waktu | Bukti yang harus terlihat |
|---|---|
| 00.00–00.30 | Simulasi 10 transaksi, perubahan stok dan dua batch hampir basi |
| 00.30–01.15 | Misi empat hari, jejak cuaca, rincian 14 L, evaluasi MOQ dan perencanaan ulang |
| 01.15–01.55 | Tiga draf, total, sisa anggaran dan persetujuan |
| 01.55–02.35 | Dua pratinjau, PDF, status pesan, penerimaan dan audit |

Uji gangguan pemasok B secara terpisah atau pulihkan katalog sebelum merekam skenario angka acuan. Uji revisi dan penolakan secara terpisah agar jalur utama dapat direkam dalam satu pengambilan.

Menurut ringkasan, registrasi ditutup 4 Januari 2027, pengumpulan dan pembekuan kode pada 6 Januari 2027 pukul 23.59 WIB, serta akses publik melalui QR perlu aktif setidaknya sampai 19 Januari 2027. Periksa kembali ketentuan pada guidebook asli sebelum submit.

- Siapkan proposal teknis PDF, poster 4:5 dengan QR, surat orisinalitas, repositori publik beserta README, aplikasi live dan video satu pengambilan 90–180 detik minimal 720p.
- Pastikan versi video, repositori dan deployment sama. Deklarasikan alat AI yang digunakan di surat orisinalitas dan pitch deck.

## Tambahan versi 0.4 — Dashboard dan dua mode akses

Ketentuan ini memperluas cakupan demo sebelumnya. Halaman pengenalan berada di /. Command Center berada di /command-center dan lima rute operasional tetap dapat dicoba secara anonim.

| ID | Prioritas | Kriteria penerimaan |
|---|---|---|
| FR-DASH-01 | P0 | /dashboard menampilkan penjualan hari ini dalam WIB, grafik 7 atau 30 hari termasuk hari ini dan hari kosong, tiga menu terlaris, stok layak pada atau di bawah ambang, batch hampir basi, jumlah PO aktif, total PO resmi dan lima aktivitas terakhir. Sisa PO parsial masih aktif. |
| FR-DASH-02 | P0 | Tampilkan cuaca dari misi terakhir, koreksi kebutuhan susu, saran berdasarkan status misi dan tautan ke Command Center. Potensi hemat susu hanya dari perbandingan draf yang menunggu tinjauan. Angka ini bukan penghematan aktual. |
| FR-AUTH-01 | P0 | Coba Demo Tanpa Login dari /login membuka /dashboard. Data sintetis terpisah per sesi. Reset hanya tersedia pada demo. Masuk tidak memindahkan data demo. |
| FR-AUTH-02 | P1 | Pendaftaran publik ditutup. Administrator membuat Owner melalui Artisan. /login membuka data toko yang sama setelah keluar dan masuk kembali. Akun baru memakai data simulasi awal yang dapat diubah. Keluar mengakhiri sesi. |
| FR-AUTH-03 | P1 | Server memeriksa peran untuk halaman, API, PDF dan ekspor. Owner mengelola toko dan menyetujui PO. Manager mengelola operasional termasuk revisi dan penerimaan, tanpa persetujuan pembelian atau pengaturan tim. Kasir hanya melihat POS, ketersediaan, riwayat kasir dan profil serta mencatat penjualan. |
| FR-SET-01 | P1 | /profile mengubah nama sendiri. Owner mengubah nama toko di /settings/store. Data antar toko terisolasi. |
| FR-AUTH-04 | P2 | /forgot-password mengirim tautan melalui layanan email yang dikonfigurasi. /reset-password/{token} memvalidasi tautan dan konfirmasi kata sandi. Tautan tidak boleh dipakai ulang. |
| FR-TEAM-01 | P2 | Owner membuat Manager atau Kasir di /team/create dengan email unik dan kata sandi awal. Owner mengaktifkan atau menonaktifkan anggota tokonya di /settings. Anggota nonaktif ditolak pada permintaan berikutnya. |

Formulir menggunakan URL terpisah. Tidak ada transaksi pembelian, pengiriman nyata atau persetujuan otomatis yang dipicu dashboard. Multi-cabang tetap di luar cakupan.
