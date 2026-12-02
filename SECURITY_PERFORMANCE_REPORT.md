# Laporan Keamanan & Performa — eadoctor.id

- **Tanggal audit:** 2 Desember 2026
- **Stack:** situs statis HTML/CSS/JS + satu endpoint PHP (`api/daftar.php`, PDO MySQL + PHPMailer), Hostinger shared hosting di belakang CDN Hostinger (hcdn). Repo GitHub `FitKerja/eadoctor.id` **publik**.
- **Cara deploy yang sebenarnya (diverifikasi setelah push 2026-12-02):** situs diperbarui oleh **integrasi Git Hostinger** yang menarik repo dari GitHub. Workflow GitHub Actions FTP (`.github/workflows/main.yml`) **selalu gagal sejak 23 Nov 2026** di langkah "Cek secrets" karena secret `FTP_SERVER/USERNAME/PASSWORD` kosong. Artinya FTP tidak pernah berjalan dalam periode itu, sehingga temuan #1 (password FTP terkirim tanpa enkripsi) tidak terjadi setidaknya sejak tanggal tersebut.
- **Cadangan sebelum perbaikan:** `D:\1. Kantor AI\arsip-eadoctor\2026-12-02-sebelum-audit-keamanan\`
- Karena Git Hostinger menarik **seluruh** repo, file ini, `README.md`, `docs-server/`, dan `.github/` ikut berada di server. Semuanya **diblokir oleh `.htaccess`** (sudah diverifikasi di live: 403/404).

### Hasil verifikasi live (2 Des 2026, setelah push 9ebdd8e)

- Semua header aktif: HSTS, CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy.
- `README.md`, laporan ini, `.htaccess`, `.git/HEAD`, dan seluruh `api/` → 403. `docs-server/` dan `.github/` → 404. `POST api/daftar.php` → 403.
- Ke-11 halaman, font, CSS/JS, data laporan, CSV, dan PDF → 200. Cache CSS/JS/font = `max-age=31536000, immutable`.
- Edge headless membuka ke-11 halaman live: **0 pelanggaran CSP, 0 gagal muat**. Kalender laporan dan carousel produk tampil.
- `.gitignore` sempat terbuka (200), lalu ditutup dengan aturan `RedirectMatch 404 /\.(?!well-known)`.

---

## 1. Temuan

| # | Temuan | Lokasi | Risiko | Status |
|---|---|---|---|---|
| 1 | Deploy FTP tanpa enkripsi (password FTP terkirim teks terbuka) | `.github/workflows/main.yml` | Tinggi | ✅ Diperbaiki (FTPS), ⚠️ perlu tindakan Anda (lihat §3) |
| 2 | `api/daftar.php` aktif di server walau tidak dipakai; `Require all denied` tidak berlaku di live (GET → 405, bukan 403) | `api/.htaccess`, `api/daftar.php` | Sedang–Tinggi | ✅ Diperbaiki (saklar 404 di kode + `.htaccess` diperkuat) |
| 3 | Tanpa CSRF/cek Origin dan tanpa rate limit di pendaftaran | `api/daftar.php` | Sedang | ✅ Diperbaiki (cek Origin + 5 per IP per jam) |
| 4 | Security headers tidak ada (HSTS, CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy) | server | Sedang | ✅ Diperbaiki (`.htaccess` root) |
| 5 | `README.md` & `.github/workflows/main.yml` bisa dibuka di situs live | server | Rendah | ✅ Diblokir lewat `.htaccess`; file sisa di server belum dihapus (lihat §3) |
| 6 | Action GitHub tidak dikunci ke SHA | workflow | Rendah | ✅ Diperbaiki |
| 7 | PHPMailer 6.9.3 | `api/lib/PHPMailer/` | Rendah | ✅ Diperbarui ke 6.12.0 |
| 8 | Kata sandi tanpa batas maksimum (bcrypt hanya 72 byte) | `api/daftar.php` | Rendah | ✅ Diperbaiki (8–72) |
| 9 | Log error di dalam web root (`api/error.log`) | `api/daftar.php` | Rendah | ✅ Diperbaiki (log PHP bawaan hosting) |
| 10 | Google Fonts memblokir render + 2 koneksi pihak ketiga | semua halaman | Sedang (performa) | ✅ Diperbaiki (self-host) |
| 11 | Cache CSS/JS hanya 7 hari padahal ber-versi | server | Rendah | ✅ Diperbaiki (1 tahun, immutable) |
| 12 | `style.css` 93 KB belum di-minify, ada aturan lama tak terpakai | `assets/css/style.css` | Rendah | ⏸️ Belum (lihat §3) |
| 13 | PDF tutorial 4,7 MB | `assets/download-dokumen/` | Rendah | ⏸️ Belum (lihat §3) |

**Sudah baik sejak awal:**
- Tidak ada rahasia di repo atau riwayat git, dan `config.php` di-gitignore.
- Semua query memakai prepared statement, dan sandi di-hash dengan bcrypt.
- Output email di-escape.
- HTTP→HTTPS sudah 301.
- `.git`, `config.php`, dan PHPMailer sudah 403.
- Brotli aktif.
- JS memakai `defer`, tanpa skrip inline.
- `innerHTML` hanya memuat data milik sendiri yang di-escape.
- Tidak ada fitur upload maupun login aktif.

---

## 2. Perbaikan yang sudah dilakukan

### Langkah 1: Deploy aman (#1, #6)

`.github/workflows/main.yml`:

```diff
-      uses: actions/checkout@v6
+      uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6
-        curl -sS --fail --connect-timeout 20 --list-only ...
+        curl -sS --fail --ssl-reqd --connect-timeout 20 --list-only ...
-      uses: SamKirkland/FTP-Deploy-Action@v4.4.0
+      uses: SamKirkland/FTP-Deploy-Action@110f9186c050f71550953127052e77650219c287 # v4.4.0
-        protocol: ftp
+        protocol: ftps
```

Server FTP Hostinger mendukung TLS (`AUTH SSL successful`). Sertifikatnya atas nama `*.hstgr.io` (Let's Encrypt), bukan `ftp.eadoctor.id`.

**Uji:** push → tab Actions → langkah "Uji login FTPS" harus hijau. Kalau gagal dengan error sertifikat, lihat §3 poin 1.

### Langkah 2: Endpoint pendaftaran dimatikan dan diperkuat (#2, #3, #8, #9)

**`api/daftar.php`:**
- Saklar: kalau `config.php` tidak ada atau `pendaftaran_aktif` bukan `true`, balasannya **404**.
- Cek header `Origin` harus sama dengan `url_situs`, kalau tidak 403. Ini pengganti token CSRF untuk API tanpa sesi.
- Rate limit 5 pendaftaran per IP per jam (file di folder temp sistem), kalau lewat 429.
- Kata sandi 8–72 karakter.
- Log memakai `error_log()` bawaan, tidak lagi `api/error.log`.

**`api/.htaccess`:** tutup seluruh folder, dengan sintaks Apache 2.4/LiteSpeed dan cadangan Apache 2.2.

**`api/config.php` (lokal, tidak di-commit):** ditambah `'pendaftaran_aktif' => false`.

**Uji setelah deploy:**

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://eadoctor.id/api/daftar.php            # harus 403 atau 404
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://eadoctor.id/api/daftar.php    # harus 403 atau 404
```

Formulir di `daftar.html` tetap berjalan seperti sebelumnya (MODE_DUMMY langsung ke link pendaftaran).

**Cara mengaktifkan kembali kelak:**
1. Isi `config.php` di server (DB, SMTP, `url_situs` = `https://eadoctor.id`, `pendaftaran_aktif` = `true`).
2. Di `api/.htaccess` ganti blok penutup dengan:

   ```apache
   Require all denied
   <Files "daftar.php">
     Require all granted
   </Files>
   ```

3. Set `MODE_DUMMY = false` di `main.js`, lalu uji satu pendaftaran.
4. Sebaiknya tambah Cloudflare Turnstile (lihat `docs-server/CLOUDFLARE-DAN-BACKUP.md`).

### Langkah 3: `.htaccess` root (#4, #5, #11)

File baru `.htaccess`. Rollback cukup dengan menghapus file ini.
- **Header:** `Strict-Transport-Security: max-age=31536000`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (kamera, mikrofon, lokasi, dan pembayaran dimatikan).
- **CSP:** `default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests`.
  - Awalnya style-src memakai `'unsafe-inline'` karena ada 17 atribut `style=""` di HTML. **Lanjutan 2 Des 2026:** ke-17 atribut itu dipindah ke class CSS (`.sprite-ikon`, `.auth__kartu--tengah`, `.isian--jebakan`, `.ed-porsi-70/20/10`), jadi `'unsafe-inline'` dihapus. **Jangan menambah atribut `style=""` atau `<style>` di HTML**, karena browser akan memblokirnya. Pakai class di `style.css`. Mengubah style lewat JS (`el.style.x = …`) tetap boleh.
- **Blokir:** `*.md, *.sql, *.log, *.bak, *.zip, *.yml, *.py, *.conf, …`, folder tersembunyi (`.git`, `.github`, `.env`, …), dan `docs-server/`, semuanya → 403/404.
- **Cache:** `.css/.js/.woff2` → `public, max-age=31536000, immutable`; gambar/PDF → 7 hari.

**Diuji lokal:** server uji mengirim CSP yang sama, lalu ke-11 halaman dibuka di Edge headless. Hasilnya **0 pelanggaran CSP / 0 error muat**. Kalender laporan dan carousel produk tetap berjalan. Uji kontrol (halaman dengan skrip inline) terbukti terdeteksi, jadi metode ujinya sahih.

**Uji setelah deploy:**

```bash
curl -sI https://eadoctor.id/ | grep -iE "strict-transport|x-frame|x-content-type|referrer|permissions|content-security"
curl -s -o /dev/null -w "%{http_code}\n" https://eadoctor.id/README.md                    # 403
curl -s -o /dev/null -w "%{http_code}\n" https://eadoctor.id/.github/workflows/main.yml   # 403/404
```

Lalu buka beranda, Produk, History Trading, dan Cara Daftar di HP dan desktop. Tekan F12 → Console: tidak boleh ada pesan "Content Security Policy". Cek juga di https://securityheaders.com.

### Langkah 4: Performa (#10)

- Font Inter, Inter Tight, dan Space Grotesk (lisensi SIL OFL) diunduh sekali ke `assets/fonts/` (6 file woff2, subset latin + latin-ext, total ±300 KB; browser hanya mengunduh yang dibutuhkan). `@font-face` ditaruh di awal `style.css`.
- Di ke-11 halaman, 2 `preconnect` dan link Google Fonts diganti `preload` untuk `inter-latin.woff2` dan `space-grotesk-latin.woff2`.
- Hasilnya: 2 koneksi DNS+TLS ke domain Google hilang, tidak ada lagi CSS pihak ketiga yang memblokir render, font di-cache 1 tahun, dan CSP lebih ketat. Tampilan tidak berubah (dicek lewat tangkapan layar).
- Versi cache: `style.css?v=20261202d`.

### Langkah 5: PHPMailer (#7)

`api/lib/PHPMailer/{Exception,PHPMailer,SMTP}.php` + LICENSE diperbarui ke **6.12.0** (versi 6.x terakhir, API sama). Seri 7.x tidak dipakai karena versi mayor baru perlu diuji tersendiri.

---

## 3. Belum dilakukan (dan alasannya)

0. **Workflow GitHub Actions FTP tidak terpakai.** (Mengubah pemicunya lewat kode ditolak oleh pengaman otomatis Claude Code, jadi harus dinonaktifkan manual.) Ke-17 run-nya tidak pernah sukses, dan deploy berjalan lewat Git Hostinger. Setiap push memicu run gagal (dan email notifikasi gagal). Pilihan:
   - **(a, disarankan)** Nonaktifkan workflow: GitHub → tab Actions → "Deploy website on push" → ⋯ → *Disable workflow*. Kode tetap tersimpan.
   - **(b)** Isi secret FTP bila ingin deploy cadangan lewat FTPS. Untuk pilihan ini, poin 1 di bawah berlaku.
1. **Pemeriksaan sertifikat FTPS** (hanya relevan kalau workflow FTP dipakai).
   - Workflow mewajibkan TLS (`--ssl-reqd`) dan **memeriksa sertifikat**. Sertifikat Hostinger atas nama `*.hstgr.io`, jadi kalau secret `FTP_SERVER` berisi `ftp.eadoctor.id` atau IP, langkah uji akan gagal dengan error sertifikat.
   - Pilihan (keputusan Anda):
     - **(a, disarankan)** Isi secret `FTP_SERVER` dengan hostname `*.hstgr.io` yang tertera di hPanel → Files → FTP Accounts, kalau tersedia.
     - **(b)** Izinkan TLS tanpa pemeriksaan nama sertifikat (tambah `--insecure` di langkah uji). Tetap terenkripsi, tetapi tidak terlindung dari penyadapan aktif (MITM). Perubahan ini sengaja tidak saya buat tanpa persetujuan eksplisit Anda.
   - Catatan: langkah upload `FTP-Deploy-Action` secara bawaan memakai `security: loose` (tidak memeriksa nama sertifikat).
2. **Ganti password FTP** di hPanel (pencegahan, prioritas rendah). Tidak ada run yang sukses, tetapi run lama sebelum 23 Nov yang gagal di langkah uji login kemungkinan sempat mengirim password lewat FTP tanpa enkripsi. Ini hanya bisa dilakukan oleh Anda.
3. **`README.md`, `.github/`, `docs-server/`, laporan ini di server.** Git Hostinger menarik seluruh repo, jadi file-file ini selalu ada di server. Semuanya diblokir `.htaccess` (terverifikasi 403/404), jadi tidak perlu dihapus.
4. **Cek isi `public_html/api/config.php` di server.** Kalau sudah berisi password DB/SMTP asli, ganti password tersebut setelah deploy, karena endpoint sebelumnya terbuka.
5. **Minify / hapus CSS tak terpakai (#12).** Lewat jaringan ±17 KB (brotli), jadi manfaatnya kecil. Situs tanpa build step, dan menghapus aturan lama berisiko merusak tampilan halaman yang jarang dibuka.
6. **Kompres PDF 4,7 MB (#13).** Tidak ada alat kompres PDF di komputer ini, dan file aslinya akan berubah (butuh izin). Saran: kompres dengan alat seperti iLovePDF/Smallpdf mode "recommended", lalu ganti filenya.
7. **Nginx/VPS.** Tidak berlaku di shared hosting. Disediakan sebagai referensi di `docs-server/`.
8. **Sudah di-push** (commit 9ebdd8e, 2 Des 2026) dan terverifikasi di live. Push ke `main` = deploy otomatis lewat Git Hostinger.

---

## 4. File konfigurasi & panduan (TAHAP 3)

| File | Isi |
|---|---|
| `.htaccess` | **Berlaku sekarang** di Hostinger |
| `docs-server/nginx-eadoctor.conf` | Nginx siap pakai untuk VPS: HTTPS + redirect, security headers, gzip/brotli, cache aset, rate limit API, blokir file sensitif |
| `docs-server/PANDUAN-VPS-UBUNTU.md` | ufw (SSH/80/443), fail2ban, SSH key + `PermitRootLogin no`, unattended-upgrades |
| `docs-server/CLOUDFLARE-DAN-BACKUP.md` | Proxy, WAF, Bot Fight, Turnstile, mode "Under Attack", tabel backup |

---

## 5. Checklist perawatan bulanan

- [ ] **Actions:** deploy terakhir hijau, tidak ada peringatan baru.
- [ ] **Header:** `curl -sI https://eadoctor.id/` masih memuat HSTS, CSP, X-Frame-Options, nosniff. Nilai securityheaders.com minimal A.
- [ ] **Console (F12):** beranda, Produk, History Trading, dan Cara Daftar tanpa error CSP atau 404.
- [ ] **File sensitif masih tertutup:** `/README.md`, `/.git/HEAD`, `/api/config.php`, `/api/daftar.php` → 403/404.
- [ ] **Versi cache:** setiap perubahan CSS/JS bulan ini sudah menaikkan `?v=` (wajib, karena cache 1 tahun).
- [ ] **Dependency:** cek rilis baru PHPMailer (https://github.com/PHPMailer/PHPMailer/releases) dan action di workflow; perbarui SHA kalau ada rilis keamanan.
- [ ] **Akun:** tidak ada akun FTP/hPanel/GitHub yang tidak dikenal. 2FA aktif di GitHub dan hPanel.
- [ ] **Backup:** backup Hostinger terbaru ada. Tiap 3 bulan uji pulihkan satu backup.
- [ ] **Repo:** `git log` tidak memuat file rahasia. `api/config.php` tetap tidak ter-commit.
- [ ] **Performa:** PageSpeed Insights (mobile) untuk beranda dibandingkan bulan lalu. Gambar baru sudah dikompres (WebP) dan memakai `loading="lazy"`.
- [ ] **Layanan luar baru** (analytics, video, dll.): domainnya sudah ditambahkan ke CSP di `.htaccess`.
