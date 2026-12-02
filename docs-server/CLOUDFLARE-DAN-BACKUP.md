# Rekomendasi Cloudflare & backup

Hostinger sudah memakai CDN sendiri (hcdn), yang menyediakan HTTPS, brotli, dan cache. Cloudflare bersifat **opsional**. Pakai bila ingin WAF, proteksi bot, dan mode darurat DDoS yang lebih lengkap. Jangan menyalakan Cloudflare proxy bersamaan dengan CDN Hostinger tanpa menguji dulu: matikan CDN Hostinger di hPanel bila Cloudflare dipakai.

## Cloudflare (paket Free sudah cukup)

1. **Tambahkan domain** eadoctor.id di Cloudflare, lalu ganti nameserver di registrar sesuai arahan Cloudflare.
2. **DNS:** record `A`/`CNAME` untuk `eadoctor.id` dan `www` → status **Proxied** (awan oranye). Record `ftp` dan email (MX, mail) tetap **DNS only** (awan abu-abu).
3. **SSL/TLS:**
   - Mode **Full (strict)**.
   - Edge Certificates: *Always Use HTTPS* = On, *Minimum TLS* = 1.2, *Automatic HTTPS Rewrites* = On.
   - HSTS: biarkan dari `.htaccess` (sudah ada), atau aktifkan di sini dengan max-age 12 bulan, tanpa preload dulu.
4. **Security → WAF:**
   - Aktifkan *Cloudflare Managed Free Ruleset*.
   - Custom rule: blokir permintaan ke path `/.git`, `/.env`, `/api/lib`, `*.sql`, `*.bak`.
   - Custom rule (bila `api/daftar.php` diaktifkan): *Managed Challenge* untuk negara yang bukan target pasar, atau rate limit 5 permintaan/menit/IP ke `/api/daftar.php`.
5. **Security → Bots:** *Bot Fight Mode* = On.
6. **Turnstile** (CAPTCHA gratis tanpa teka-teki): pasang di formulir daftar saat `api/daftar.php` diaktifkan, dan verifikasi token-nya di PHP.
7. **Saat diserang DDoS:**
   - Security → Settings → *Security Level* = **I'm Under Attack**. Pengunjung melihat pemeriksaan ±5 detik.
   - Kembalikan ke *Medium* setelah serangan reda.
8. **Caching:**
   - *Browser Cache TTL* = **Respect Existing Headers** (header dari `.htaccess` sudah tepat).
   - Setelah deploy besar, jalankan *Purge Everything* bila ada aset tanpa `?v=`.

## Backup otomatis

| Apa | Di mana | Cara | Frekuensi |
|---|---|---|---|
| Kode situs | GitHub `FitKerja/eadoctor.id` | Setiap perubahan di-commit & push (sudah berjalan) | Setiap perubahan |
| File di server (`public_html`) | hPanel → Files → Backups | Backup otomatis Hostinger, sesuai paket (harian/mingguan) | Cek bulanan |
| Database MySQL (bila dipakai) | hPanel → Databases → Backups | Backup otomatis Hostinger + unduh manual `.sql` | Mingguan |
| `api/config.php` (berisi rahasia) | Pengelola kata sandi (Bitwarden/1Password) | Simpan isinya, **jangan** di GitHub | Saat berubah |
| Data laporan trading | Folder `assets/data/laporan/` di repo GitHub | Ikut commit | Setiap laporan |
| Cadangan lokal | `D:\1. Kantor AI\arsip-eadoctor\` + satu salinan di drive eksternal/cloud | Salin manual | Bulanan |

**Uji pemulihan** minimal 3 bulan sekali: unduh satu backup Hostinger dan pastikan file serta database bisa dibuka.
