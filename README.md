# EADOCTOR

Situs Expert Advisor trading. Situs statis (HTML/CSS/JS), tema zamrud gelap dengan aksen emas, diturunkan dari gaya SLIMFie.

## Struktur

```
index.html          Halaman utama: Home, Tentang, Investor, Promosi
daftar.html         Halaman Daftar (kerangka, belum terhubung server)
masuk.html          Halaman Login (kerangka, belum terhubung server)
assets/favicon.svg  Logo/ikon
assets/css/style.css
assets/js/main.js   Navigasi, menu seluler, tombol WhatsApp, animasi
assets/img/         Foto & gambar
```

## Mengisi konten

- Cari teks `[Konten menyusul]`, `[...]`, dan `—` di `index.html`, lalu ganti dengan konten asli.
- Bagian yang perlu diisi ditandai komentar `<!-- KONTEN: ... -->`.
- Foto: simpan di `assets/img/`, lalu ganti `<div class="bingkai-foto">` dengan `<img>`.

## WhatsApp

Isi nomor di `assets/js/main.js`:

```js
var NOMOR_WA = "6281234567890"; // format internasional tanpa +
```

Selama kosong, tombol menampilkan "Nomor WhatsApp admin segera tersedia".

## Belum ada

- Sistem akun (Daftar/Login) masih tampilan saja.
- Deploy & domain.

## Cache CSS/JS

Sejak audit 2026-12-02, `.htaccess` menyuruh browser menyimpan semua file `.css`, `.js`, dan font **selama 1 tahun (immutable)**. Karena itu setiap kali `style.css`, `main.js`, atau `laporan.js` diubah, **wajib** naikkan angka versi di semua halaman HTML. Tanpa itu pengunjung lama tidak akan pernah melihat perubahan:

```html
<link rel="stylesheet" href="assets/css/style.css?v=20261121" />
<script src="assets/js/main.js?v=20261121" defer></script>
```

Ganti angkanya dengan tanggal hari ini (cari-ganti di semua file `.html`).

## Keamanan (audit 2026-12-02)

- `.htaccess` (root): security headers (HSTS, CSP, X-Frame-Options, dll.), blokir file sensitif, cache. Bila menambah layanan luar (analytics, embed video, font luar), tambahkan domainnya di baris `Content-Security-Policy`, karena kalau tidak, layanan itu akan diblokir browser. CSP juga melarang atribut `style=""` dan `<style>` di HTML: pakai class di `style.css`.
- `api/daftar.php` mati (404) sampai `'pendaftaran_aktif' => true` diisi di `api/config.php` di server **dan** `api/.htaccess` dibuka khusus untuk daftar.php.
- Font di-self-host di `assets/fonts/` (tidak lagi dari Google Fonts).
- Laporan lengkap: `SECURITY_PERFORMANCE_REPORT.md`. Panduan server/Cloudflare/backup: `docs-server/`. Keduanya ikut tertarik ke server oleh Git Hostinger, tetapi diblokir `.htaccess` (403/404).
