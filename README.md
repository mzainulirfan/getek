# OCR Kamera HP

Static web app sederhana untuk membaca teks dari kamera HP langsung di browser menggunakan Tesseract.js.

## Fitur

- Kamera otomatis aktif saat aplikasi dibuka
- Tampilan kamera full-focus dengan kontrol ala lens scanner
- Pilih area teks dengan kotak scan yang bisa digeser dan di-resize
- Sekali klik untuk scan area terpilih dan jalankan OCR
- Copy hasil teks ke clipboard
- Reset untuk scan ulang

## Menjalankan Lokal

Karena browser biasanya membatasi kamera ke `https://` atau `localhost`, jalankan app ini dari local server sederhana.

Contoh dengan VS Code Live Server atau server statis lain:

1. Buka folder project ini.
2. Jalankan server lokal yang mengarah ke folder project.
3. Akses dari browser lewat `http://localhost:<port>`.

Jika file dibuka langsung via `file://`, akses kamera bisa gagal tergantung browser.

## Struktur Project

- `index.html` untuk layout utama
- `style.css` untuk tampilan mobile-first
- `app.js` untuk logika kamera, scan cepat, OCR, copy, dan reset
- `vercel.json` untuk konfigurasi deploy statis

## Deploy ke Vercel

1. Push project ke repository Git.
2. Login ke Vercel.
3. Import repository.
4. Pilih preset `Other`.
5. Deploy tanpa build command tambahan.

Vercel akan menyediakan HTTPS otomatis, sehingga akses kamera bisa berjalan lebih aman di browser mobile.

## Catatan Teknis

- OCR v1 menggunakan model bahasa `eng` sesuai PRD.
- Akurasi OCR sangat bergantung pada fokus kamera, pencahayaan, ukuran teks, dan kestabilan tangan.
- Teks kecil, blur, atau miring bisa sulit terbaca.
- Browser harus mendukung `navigator.mediaDevices.getUserMedia`, `canvas`, dan `navigator.clipboard`.
- Jika clipboard API gagal, hasil OCR tetap bisa dipilih manual dari textarea.
