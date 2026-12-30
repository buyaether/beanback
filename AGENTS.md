# BeanBack

Ikuti [panduan proyek](md/AGENTS.md). Aplikasi memakai Laravel dan Inertia React. Jalankan perintah di folder yang memuat artisan.

## Aturan formulir data

- Setiap formulir untuk menambah atau mengedit data wajib memiliki halaman dan URL tersendiri yang bisa dimuat ulang. Gunakan tautan biasa atau Inertia Link dari halaman asal.
- Jangan menempatkan formulir input data di pop-up, modal, dialog, drawer atau overlay, termasuk pada ponsel. Aturan ini juga berlaku untuk pencatatan penerimaan dan revisi misi.
- Sediakan judul halaman, tautan kembali, tombol Batal dan tindakan Simpan yang jelas. Jika validasi gagal, pertahankan isian dan tampilkan kesalahan pada halaman. Setelah berhasil atau batal, kembali ke daftar atau halaman asal.
- Dialog hanya untuk pratinjau, informasi, navigasi atau konfirmasi singkat tanpa kolom input. Uji URL, muat ulang, validasi, simpan dan batal pada desktop serta ponsel.
