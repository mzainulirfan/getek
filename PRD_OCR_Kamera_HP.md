# PRD — Aplikasi Deteksi Teks dari Kamera HP

## 1. Ringkasan Produk

Aplikasi ini adalah web sederhana yang dapat membuka kamera HP untuk mendeteksi teks dari objek fisik, seperti label paket, nota, dokumen, tulisan pada kemasan, atau nomor resi. Aplikasi dibuat tanpa framework agar ringan, mudah dipahami, dan mudah di-deploy ke Vercel.

Fokus tahap awal adalah membuat tampilan frontend dan fungsi dasar OCR menggunakan kamera HP.

---

## 2. Tujuan

Tujuan utama aplikasi:

1. Membuka kamera HP langsung dari browser.
2. Mengambil gambar dari kamera.
3. Membaca teks dari gambar menggunakan OCR.
4. Menampilkan hasil teks yang terdeteksi.
5. Memudahkan user menyalin hasil teks.
6. Bisa digunakan di perangkat mobile.
7. Bisa di-deploy ke Vercel sebagai static web app.

---

## 3. Target Pengguna

Target pengguna aplikasi:

- Admin toko online.
- Staff gudang atau packing.
- Penjual marketplace.
- User yang sering membaca nomor resi, label, atau teks dari gambar.
- User yang ingin input teks tanpa mengetik manual.

---

## 4. Masalah yang Ingin Diselesaikan

Saat ini user sering harus mengetik teks secara manual dari label, nota, atau paket. Cara ini rawan salah, lambat, dan tidak efisien.

Dengan aplikasi ini, user cukup membuka kamera HP, mengarahkan kamera ke teks, lalu aplikasi membantu membaca dan menampilkan teks tersebut.

---

## 5. Scope Tahap Awal

### Termasuk

- Halaman utama aplikasi.
- Akses kamera HP.
- Tombol ambil gambar.
- Preview gambar hasil capture.
- Proses OCR dari gambar.
- Tampilan hasil teks.
- Tombol copy hasil teks.
- Tombol reset / scan ulang.
- Tampilan mobile-first.
- Deploy sebagai static site di Vercel.

### Tidak Termasuk

- Login user.
- Database.
- Backend custom.
- Riwayat scan permanen.
- Multi-user.
- Export PDF/Excel.
- Integrasi marketplace.
- Deteksi barcode/QR tahap awal.

---

## 6. Teknologi yang Digunakan

Karena ingin sederhana dan tanpa framework, teknologi yang digunakan:

- HTML
- CSS
- JavaScript Vanilla
- Tesseract.js untuk OCR
- Vercel untuk deployment

Library OCR dapat digunakan melalui CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"></script>
```

Struktur project tetap sederhana dan bisa langsung dijalankan sebagai static web.

---

## 7. Struktur File Project

```txt
ocr-camera-app/
├── index.html
├── style.css
├── app.js
├── README.md
└── vercel.json
```

Penjelasan:

- `index.html` berisi struktur halaman.
- `style.css` berisi styling tampilan.
- `app.js` berisi logic kamera, capture, OCR, copy, dan reset.
- `README.md` berisi dokumentasi cara menjalankan project.
- `vercel.json` opsional untuk konfigurasi deploy static site.

---

## 8. User Flow

### Flow Utama

1. User membuka aplikasi dari browser HP.
2. User klik tombol **Buka Kamera**.
3. Browser meminta izin akses kamera.
4. Kamera aktif dan tampil di halaman.
5. User mengarahkan kamera ke teks.
6. User klik tombol **Ambil Gambar**.
7. Aplikasi menampilkan preview gambar.
8. User klik tombol **Baca Teks**.
9. Aplikasi memproses gambar menggunakan OCR.
10. Hasil teks ditampilkan di area hasil.
11. User bisa menyalin teks dengan tombol **Copy**.
12. User bisa scan ulang dengan tombol **Scan Ulang**.

---

## 9. Fitur Utama

### 9.1 Buka Kamera

Deskripsi:
User dapat membuka kamera HP melalui browser.

Kebutuhan:

- Menggunakan `navigator.mediaDevices.getUserMedia()`.
- Default menggunakan kamera belakang jika tersedia.
- Jika kamera gagal dibuka, tampilkan pesan error.

Acceptance Criteria:

- Kamera tampil di halaman setelah user memberi izin.
- Jika izin kamera ditolak, muncul pesan yang mudah dipahami.
- Kamera belakang diprioritaskan di perangkat mobile.

---

### 9.2 Ambil Gambar

Deskripsi:
User dapat mengambil gambar dari kamera aktif.

Kebutuhan:

- Menggunakan elemen `<video>` untuk live camera.
- Menggunakan `<canvas>` untuk menangkap frame.
- Preview hasil capture ditampilkan setelah gambar diambil.

Acceptance Criteria:

- Tombol ambil gambar hanya aktif jika kamera sudah terbuka.
- Setelah gambar diambil, preview tampil dengan jelas.
- Gambar yang diambil bisa diproses OCR.

---

### 9.3 Baca Teks / OCR

Deskripsi:
Aplikasi membaca teks dari gambar hasil capture.

Kebutuhan:

- Menggunakan Tesseract.js.
- Bahasa awal: English (`eng`).
- Bisa membaca teks cetak seperti nomor resi, label, dan dokumen sederhana.
- Tampilkan loading saat proses OCR berjalan.

Acceptance Criteria:

- User dapat menjalankan proses OCR setelah capture gambar.
- Saat proses berlangsung, tombol tidak bisa diklik berulang.
- Hasil OCR tampil di area hasil.
- Jika teks tidak terdeteksi, tampilkan pesan bahwa teks belum terbaca.

---

### 9.4 Copy Hasil Teks

Deskripsi:
User dapat menyalin hasil OCR ke clipboard.

Kebutuhan:

- Menggunakan `navigator.clipboard.writeText()`.
- Tampilkan feedback setelah teks berhasil disalin.

Acceptance Criteria:

- Tombol copy aktif jika hasil OCR tersedia.
- Setelah copy berhasil, muncul pesan “Teks berhasil disalin”.

---

### 9.5 Scan Ulang

Deskripsi:
User dapat mengulang proses scan dari awal.

Kebutuhan:

- Menghapus preview gambar.
- Menghapus hasil OCR.
- Mengembalikan tampilan ke mode kamera.

Acceptance Criteria:

- Tombol scan ulang membersihkan hasil sebelumnya.
- User bisa langsung mengambil gambar baru.

---

## 10. Desain Tampilan

Aplikasi dibuat dengan pendekatan mobile-first.

### Layout Mobile

Urutan komponen:

1. Header aplikasi.
2. Deskripsi singkat.
3. Area kamera / preview.
4. Tombol aksi utama.
5. Area status/loading.
6. Area hasil teks.
7. Tombol copy dan scan ulang.

### Contoh Struktur Tampilan

```txt
+--------------------------------+
| Deteksi Teks Kamera            |
| Scan teks dari kamera HP       |
+--------------------------------+
|                                |
|        Area Kamera             |
|                                |
+--------------------------------+
| [Buka Kamera] [Ambil Gambar]   |
| [Baca Teks]                    |
+--------------------------------+
| Status: Siap digunakan         |
+--------------------------------+
| Hasil Teks                     |
| ------------------------------ |
| Nomor resi / teks muncul di sini |
+--------------------------------+
| [Copy Teks] [Scan Ulang]       |
+--------------------------------+
```

---

## 11. Komponen UI

### Header

Isi:

- Nama aplikasi: **OCR Kamera HP**
- Subtitle: **Deteksi teks langsung dari kamera**

### Camera Box

Isi:

- Video kamera aktif.
- Preview gambar setelah capture.
- Placeholder jika kamera belum dibuka.

### Action Buttons

Tombol:

- Buka Kamera
- Ambil Gambar
- Baca Teks
- Copy Teks
- Scan Ulang

### Result Box

Isi:

- Textarea atau div untuk menampilkan hasil OCR.
- Bisa dipilih dan disalin manual.

### Status Box

Isi:

- Pesan proses aplikasi.
- Contoh:
  - “Kamera belum dibuka.”
  - “Kamera aktif.”
  - “Memproses teks...”
  - “Teks berhasil dibaca.”
  - “Teks berhasil disalin.”

---

## 12. Requirement Fungsional

### FR-001 — Membuka Kamera

Sistem harus dapat meminta akses kamera ke browser dan menampilkan video kamera jika izin diberikan.

### FR-002 — Capture Gambar

Sistem harus dapat mengambil frame dari video kamera dan mengubahnya menjadi gambar untuk diproses.

### FR-003 — OCR Gambar

Sistem harus dapat membaca teks dari gambar menggunakan Tesseract.js.

### FR-004 — Menampilkan Hasil OCR

Sistem harus menampilkan hasil OCR dalam area hasil teks.

### FR-005 — Copy Clipboard

Sistem harus menyediakan tombol untuk menyalin hasil OCR ke clipboard.

### FR-006 — Reset Scan

Sistem harus menyediakan tombol untuk menghapus hasil dan melakukan scan ulang.

### FR-007 — Error Handling

Sistem harus menampilkan pesan error jika kamera gagal dibuka, OCR gagal, atau tidak ada gambar yang bisa diproses.

---

## 13. Requirement Non-Fungsional

### NFR-001 — Mobile Friendly

Aplikasi harus nyaman digunakan di layar HP.

### NFR-002 — Ringan

Aplikasi tidak menggunakan framework berat.

### NFR-003 — Mudah Deploy

Aplikasi harus bisa langsung di-deploy ke Vercel sebagai static site.

### NFR-004 — HTTPS Required

Akses kamera di browser biasanya membutuhkan HTTPS. Saat deploy di Vercel, HTTPS sudah tersedia otomatis.

### NFR-005 — Mudah Dikembangkan

Kode harus dipisah antara HTML, CSS, dan JavaScript agar mudah dipahami junior engineer.

---

## 14. Validasi dan Error Message

| Kondisi | Pesan |
|---|---|
| Kamera belum dibuka | Kamera belum aktif. Klik tombol Buka Kamera. |
| Izin kamera ditolak | Akses kamera ditolak. Aktifkan izin kamera di browser. |
| Tidak ada gambar | Ambil gambar terlebih dahulu. |
| OCR gagal | Gagal membaca teks. Coba ambil gambar yang lebih jelas. |
| Teks kosong | Teks belum terdeteksi. Pastikan gambar tidak blur dan pencahayaan cukup. |
| Copy gagal | Gagal menyalin teks. Silakan salin manual. |

---

## 15. Batasan Teknis

- Akurasi OCR bergantung pada kualitas gambar.
- Teks kecil, blur, miring, atau kurang cahaya bisa sulit terbaca.
- Tulisan tangan tidak menjadi prioritas tahap awal.
- OCR di browser bisa terasa lambat di HP spek rendah.
- Browser harus mendukung kamera dan clipboard API.
- Akses kamera membutuhkan HTTPS atau localhost.

---

## 16. Deployment ke Vercel

### Cara Deploy

1. Buat folder project.
2. Masukkan file:
   - `index.html`
   - `style.css`
   - `app.js`
   - `README.md`
3. Push ke GitHub.
4. Login ke Vercel.
5. Import repository.
6. Pilih framework preset: **Other**.
7. Deploy.

Karena project static, tidak perlu build command khusus.

### Contoh `vercel.json`

```json
{
  "cleanUrls": true,
  "trailingSlash": false
}
```

---

## 17. Task Pengembangan

### Task 1 — Setup Project

- Buat folder project.
- Buat file `index.html`, `style.css`, dan `app.js`.
- Hubungkan CSS dan JS ke HTML.

### Task 2 — Buat Layout HTML

- Buat header.
- Buat area kamera.
- Buat tombol aksi.
- Buat area status.
- Buat area hasil OCR.

### Task 3 — Styling CSS

- Buat layout mobile-first.
- Buat camera box responsive.
- Buat tombol yang mudah ditekan di HP.
- Buat tampilan hasil teks yang mudah dibaca.

### Task 4 — Implementasi Kamera

- Gunakan `getUserMedia()`.
- Tampilkan stream kamera ke elemen video.
- Prioritaskan kamera belakang.

### Task 5 — Implementasi Capture

- Ambil frame dari video.
- Render ke canvas.
- Tampilkan preview gambar.

### Task 6 — Implementasi OCR

- Tambahkan Tesseract.js via CDN.
- Proses gambar dari canvas.
- Tampilkan loading.
- Tampilkan hasil OCR.

### Task 7 — Implementasi Copy

- Copy hasil OCR ke clipboard.
- Tampilkan feedback sukses/gagal.

### Task 8 — Implementasi Reset

- Bersihkan preview.
- Bersihkan hasil OCR.
- Reset status aplikasi.

### Task 9 — Testing Mobile

- Test di Chrome Android.
- Test izin kamera.
- Test capture gambar.
- Test OCR dengan teks jelas.
- Test copy hasil OCR.

### Task 10 — Deploy

- Push ke GitHub.
- Deploy ke Vercel.
- Test URL hasil deploy di HP.

---

## 18. Rules untuk Developer

1. Jangan gunakan framework seperti React, Vue, Angular, Next.js, atau Svelte.
2. Gunakan HTML, CSS, dan JavaScript vanilla.
3. Pisahkan kode ke file yang jelas.
4. Jangan gunakan database di tahap awal.
5. Jangan gunakan backend di tahap awal.
6. Semua fitur harus berjalan di browser.
7. Desain harus mobile-first.
8. Tombol harus besar dan mudah ditekan di HP.
9. Berikan pesan status yang jelas untuk user.
10. Hindari kode yang terlalu kompleks.
11. Komentar kode secukupnya agar junior engineer mudah memahami.
12. Pastikan aplikasi bisa berjalan di `localhost` dan setelah deploy ke Vercel.

---

## 19. Ide Pengembangan Lanjutan

Setelah versi awal selesai, aplikasi bisa dikembangkan dengan fitur:

- Deteksi barcode dan QR.
- Riwayat hasil scan.
- Export hasil ke CSV.
- Filter khusus nomor resi.
- Auto-detect nomor resi dari hasil OCR.
- Kirim hasil ke WhatsApp.
- Mode batch scan banyak gambar.
- Integrasi dengan sistem order internal.

---

## 20. Success Metric

Aplikasi dianggap berhasil jika:

1. Kamera HP bisa terbuka dari browser.
2. User bisa mengambil gambar.
3. OCR bisa membaca teks dari gambar yang jelas.
4. Hasil teks bisa disalin.
5. Aplikasi bisa digunakan dari HP setelah deploy di Vercel.
6. Tidak memerlukan backend atau database.

---

## 21. Catatan Penting

Untuk membaca nomor resi, OCR bisa digunakan, tetapi hasilnya tidak selalu 100% akurat. Jika label paket memiliki barcode atau QR, fitur scan barcode bisa menjadi pengembangan lanjutan karena biasanya lebih akurat dibanding OCR teks biasa.
