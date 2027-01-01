# BeanBack · Alur pengguna dan sistem

Acuan implementasi untuk [PRD v0.3](./PRD_BeanBack.md) dan [spesifikasi teknis](./TECH.md). Satu sesi mewakili satu lokasi demo. Pengguna dapat memulai misi langsung dari halaman utama tanpa mencatat penjualan terlebih dahulu.

## 1. Dari penjualan hingga penerimaan

```mermaid
flowchart TD
    A["Buka demo tanpa login"] --> B["Command Center"]
    A --> C["Kasir Mini"]
    C --> D{"Semua bahan cukup?"}
    D -->|Tidak| E["Perbaiki keranjang atau tambah stok"]
    E --> C
    D -->|Ya| F["Catat penjualan dan potong batch FIFO"]
    F -->|Ambang minimum tercapai| B
    F -->|Stok aman| C
    B --> G["Isi horizon dan anggaran"]
    G --> H["Agen menghitung kebutuhan dan mencari pasokan"]
    H -->|Kebutuhan nol| I["Selesai tanpa PO"]
    H -->|Kendala| J{"Masih ada alternatif dan jatah hitung ulang?"}
    J -->|Ya| H
    J -->|Tidak| K["Tampilkan kekurangan dan pilihan perubahan"]
    K --> G
    H -->|Layak| L["Tinjau Order Slip dan alasan per bahan"]
    L -->|Revisi| G
    L -->|Tolak| M["Misi ditolak"]
    L -->|Setujui| N{"Versi dan data masih valid?"}
    N -->|Tidak| O["Tampilkan perubahan dan hitung ulang"]
    O --> H
    N -->|Ya| P["Simpan persetujuan, PO, incoming, outbox dan audit"]
    P --> Q["PO dan Audit Log"]
    Q --> R["Konfirmasi jumlah aktual per item"]
    R --> S["Tambahkan batch dan kurangi sisa dalam perjalanan"]
    S -->|Masih ada sisa| Q
    S -->|Semua diterima| T["Tutup penerimaan PO"]
    S --> U["Stok tersedia di inventaris dan kasir"]
```

**Kapan stok berubah?** Penjualan mengurangi stok layak. Penambahan batch manual dan penerimaan fisik menambahnya. Menyetujui PO hanya menambah barang dalam perjalanan. Penerimaan parsial langsung menambah jumlah yang benar-benar tiba.

## 2. Titik masuk dan tindakan per halaman

Halaman publik di / memperkenalkan alur pengadaan. Pengunjung dapat mencoba demo di `/dashboard`, masuk dengan akun yang tersedia. Tautan Kembali dari halaman masuk menuju /. Setelah masuk, Owner dan Manager langsung menuju /command-center dan Kasir menuju /pos. Aturan yang sama berlaku ketika pengguna yang sudah masuk membuka /.

Untuk tambah, edit, penerimaan dan revisi, buka halaman formulir khusus. Jika isian salah, tampilkan pesan di halaman dan pertahankan isian. Batal kembali tanpa mutasi. Simpan yang berhasil kembali ke halaman induk dan menampilkan hasilnya.

| Halaman | Tindakan pengguna | Respons sistem |
|---|---|---|
| Command Center · /command-center | Isi jumlah hari dan anggaran, jalankan misi | Tampilkan progres pada Order Slip. Buka Lihat Jejak Agen untuk melihat alat, sumber, hasil dan kegagalan. |
| Stok & Batch · /inventory | Filter status, periksa resep dan promo, pilih + Tambah Bahan / Batch | Validasi jumlah positif, satuan dan tanggal. Buat kode unik, hitung batas pakai, perbarui jumlah kritis dari data. |
| Pemasok · /suppliers | Tambah pemasok, kelola harga, MOQ, kemasan, ongkir dan waktu kirim | Simpan katalog. Stok Habis / Slot Penuh mengeluarkan kandidat. Reset katalog memulihkan data pemasok tanpa mengubah PO historis. |
| Kasir Mini · /pos | Pilih dari enam menu dan dua promo, lalu Catat Pesanan atau Simulasi 10 Transaksi | Uraikan resep paket, jumlahkan bahan yang sama, konversi satuan dan cek seluruh kebutuhan. Jika gagal, tampilkan bahan yang kurang dan pertahankan keranjang. |
| PO & Audit Log · /orders | Bandingkan PO, unduh PDF, periksa pesan, catat penerimaan dan ekspor audit | Tampilkan status pesan dan penerimaan secara terpisah. Ekspor CSV mengikuti filter sesi aktif. |

Pada semua halaman tampilkan **Data Simulasi**. Saat membuka demo, gunakan sesi anonim aktif atau siapkan workspace sintetis baru. **Reset Demo → Batal** mempertahankan data. **Reset Demo → Konfirmasi** mengganti workspace sesi itu saja. Abaikan hasil proses dari workspace lama. Reset katalog hanya memulihkan katalog.

## 3. Enam langkah misi

| Langkah | Alat | Bukti yang dilihat pengguna |
|---|---|---|
| 1 | get_inventory_batches | Batch layak, jumlah dan tanggal, sisa PO beserta ETA |
| 2 | get_weather_forecast | Prakiraan Bogor, waktu pengambilan dan label langsung, simulasi atau tidak tersedia |
| 3 | calculate_menu_demand | Periode penjualan, proyeksi harian per menu, konversi resep dan tanggal kekurangan pertama |
| 4 | search_suppliers | Harga, ketersediaan, waktu kirim, MOQ dan kelipatan kemasan |
| 5 | evaluate_moq_and_waste | Perbandingan total keranjang, surplus dan alasan mengganti kandidat |
| 6 | generate_draft_po_pdf | Draf per pemasok, ongkir, total, sisa anggaran dan permintaan persetujuan |

Tahap yang tidak diperlukan boleh dilewati dengan alasan tercatat. Simpan progres setelah setiap tahap. Ketika halaman dimuat ulang, baca misi terakhir dan lanjutkan tahap yang belum selesai. Dua tab tidak boleh mengeksekusi tahap yang sama. Menutup semua tab menjeda pemanggilan tahap selanjutnya.

### Mengapa jumlah ini?

Buka rincian dari baris Order Slip. Gunakan versi perhitungan yang menghasilkan draf tersebut. Contoh simulasi Fresh Milk selama empat hari memakai rata-rata 20 porsi per hari dan resep 250 mL per porsi.

| Komponen | Hasil |
|---|---:|
| Permintaan dasar selama empat hari | 20 L |
| Koreksi cuaca simulasi +10% | +2 L |
| Stok layak terpakai | −6 L |
| Barang masuk tepat waktu | −2 L |
| Kebutuhan bersih | **14 L** |
| Pembelian B dengan MOQ 6 L dan kemasan 1 L | **14 L** |

Tampilkan juga tanggal pertama kekurangan dan alasan pemilihan pemasok. Untuk susu saja, A membutuhkan Rp529.000 dan menyisakan 10 L. B membutuhkan Rp351.000. Selisih Rp178.000 berlaku untuk perbandingan susu saja. Hitung ulang ongkir satu kali per pemasok untuk seluruh keranjang.

## 4. Status misi dan tindakan pemulihan

```mermaid
stateDiagram-v2
    [*] --> QUEUED
    QUEUED --> RUNNING
    RUNNING --> REPLANNING : Kendala pasokan atau MOQ
    REPLANNING --> RUNNING : Coba alternatif
    RUNNING --> NO_PURCHASE : Kebutuhan nol
    RUNNING --> BLOCKED : Tidak ada rencana layak
    RUNNING --> FAILED : Layanan penting gagal
    FAILED --> RUNNING : Coba lagi
    BLOCKED --> QUEUED : Ubah parameter
    RUNNING --> PENDING_APPROVAL : Draf siap
    PENDING_APPROVAL --> QUEUED : Revisi atau data berubah
    PENDING_APPROVAL --> REJECTED : Tolak
    PENDING_APPROVAL --> APPROVED : Transaksi berhasil
    APPROVED --> [*]
    REJECTED --> [*]
    NO_PURCHASE --> [*]
```

| Kejadian | Respons yang diharapkan |
|---|---|
| Cuaca tidak tersedia | Tampilkan peringatan, gunakan koreksi 0% dan lanjutkan. Pada contoh susu, kebutuhan menjadi 12 L. |
| Gemini gagal | Simpan masukan, catatan dan jejak. Coba Lagi melanjutkan proses tanpa membuat PO. |
| Pemasok kosong, terlambat atau MOQ menyebabkan surplus | Catat alasan dan evaluasi ulang maksimal dua kali otomatis per versi misi. Jangan memilih pemasok yang masih dinonaktifkan. |
| Anggaran Rp2.000.000, opsi termurah Rp2.006.000 | Tampilkan kekurangan Rp6.000, blokir persetujuan di server dan tawarkan perubahan anggaran, horizon atau pemasok. |
| Revisi dengan Catatan | Simpan catatan, buat versi baru dan kembali ke tinjauan setelah perhitungan. Persetujuan lama tidak berlaku. |
| Tolak Misi | Catat keputusan dan akhiri tanpa PO, incoming atau pesan. |
| Harga, jumlah, ETA atau anggaran berubah sebelum persetujuan | Tolak draf usang, tampilkan perbedaan, hitung ulang dan minta keputusan baru. |
| Penyimpanan gagal atau koneksi terputus | Batalkan transaksi yang gagal. Bila hasil belum diketahui, baca status dan ulangi dengan kunci permintaan yang sama. |

## 5. Persetujuan, pesan dan penerimaan

1. **Setujui & Eksekusi** mengirim versi draf dan kunci permintaan. Backend memverifikasi sesi, keputusan manusia, data terkini dan anggaran dalam transaksi. Jika dua klik berhasil diproses, keduanya mengacu pada ID PO yang sama.
2. **PO & Audit Log** menampilkan PO resmi setelah transaksi berhasil. Di desktop mulai 1024 px, buka A, B lalu C untuk menyisakan B dan C. Di bawah 1024 px gunakan satu dialog bertab. Setiap panel dapat ditutup. Satu contoh JSON tersedia di Detail Teknis Webhook dalam pratinjau.
3. **Pesan** menggunakan outbox simulasi pada demo publik. Jika gagal, Coba Kirim Lagi mengulang pesan yang gagal saja. Unduhan PDF memakai rincian PO historis. Keduanya tidak mengubah stok.
4. **Konfirmasi Barang Diterima** menampilkan jumlah dipesan, sudah diterima, sisa dan input jumlah datang beserta tanggal. Tolak jumlah negatif, jumlah melebihi sisa atau semua nol. Setelah penyimpanan, tampilkan jumlah baru dan riwayat penerimaan.

| PO Dairy Lokal B | Stok bertambah pada langkah ini | Sisa dalam perjalanan | Status PO |
|---|---|---|---|
| Disetujui | 0 L | 14 L susu dan 6 L oat | PENDING |
| Pengiriman pertama | 12 L susu dan 6 L oat | 2 L susu | PARTIAL |
| Pengulangan ID penerimaan pertama | 0 L | 2 L susu | PARTIAL |
| Pengiriman kedua dengan ID baru | 2 L susu | 0 L | RECEIVED |

Penerimaan penuh langsung berpindah dari PENDING ke RECEIVED. Dua PO pemasok lain tetap menunggu. Sesudah penerimaan, perhitungan berikutnya hanya memakai sisa dalam perjalanan agar jumlah yang sama tidak dihitung dua kali.

## 6. Skenario demo acuan

Gunakan data sintetis dengan cuaca simulasi berlabel dan kondisi stok setelah simulasi yang sesuai contoh. Pastikan pemasok B aktif. Jalankan pengujian kegagalan pada sesi terpisah.

| Waktu video | Tindakan dan bukti |
|---|---|
| 00.00–00.30 | Simulasi 10 transaksi. Perlihatkan pengurangan FIFO dan batch kritis #FM-04 serta #BC-11. |
| 00.30–01.15 | Jalankan empat hari dengan Rp2.500.000. Buka jejak, alasan kebutuhan 14 L dan evaluasi MOQ. |
| 01.15–01.55 | Tinjau PO Rp609.000, Rp705.000 dan Rp692.000. Total Rp2.006.000, sisa Rp494.000. Setujui. |
| 01.55–02.35 | Bandingkan dua PO, unduh PDF, tunjukkan pesan simulasi, penerimaan dan perubahan stok pada audit. |

Owner membuka Pengaturan toko dari ikon roda gigi di kanan navigasi. /settings menampilkan Kelola Pegawai dan /settings/store menampilkan Kelola Toko. Pendaftaran publik ditutup.
