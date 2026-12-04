---
name: update
description: Deploy perubahan situs EADOCTOR dari folder ini ke GitHub (main) dan eadoctor.id, lalu pastikan situs live sudah sama. Jalankan saat pengguna mengetik /update atau minta "update", "deploy", atau "update lagi" untuk eadoctor.
disable-model-invocation: true
---

# /update: deploy eadoctor.id

Situs statis (HTML/CSS/JS) di repo `FitKerja/eadoctor.id`. Setiap push ke branch `main` otomatis tayang di https://eadoctor.id (Git Hostinger menarik repo; dulu lewat GitHub Actions FTP). Laporan ke pengguna dalam bahasa Indonesia yang sederhana.

## 1. Cek keadaan

```bash
git branch --show-current          # harus main
git fetch -q origin && git status -sb
git log --oneline -3
git diff --stat
git ls-files --others --exclude-standard
grep -hoE '(style\.css|main\.js|laporan\.js)\?v=[0-9a-z]+' *.html | sort | uniq -c
```

- Bukan di `main`, atau `main` tertinggal/bercabang dari `origin/main`: berhenti dan tanyakan dulu.
- Tidak ada perubahan: commit terbaru mungkin sudah di-push pengguna sendiri. Lanjut ke langkah 5 (cek live) dan laporkan bahwa tidak ada yang perlu di-commit.
- Baca diff (`git diff | grep -E '^[+-][^+-]'`) supaya bisa menjelaskan isi update ke pengguna. Kalau ada perubahan harga, paket, atau nomor akun, cari sisa nilai lama di semua `*.html`, `assets/js/*.js`, dan `assets/data/` sebelum deploy.

## 2. File yang TIDAK boleh ikut

Git Hostinger menarik seluruh repo ke server, jadi semua yang di-commit bisa dibuka publik, kecuali yang diblokir `.htaccess` (dotfile, `.md`, `docs-server/`, `api/config.php`, dan sebagainya).

- Jangan pakai `git add -A`. Stage file satu per satu.
- File untracked yang tidak dirujuk halaman mana pun (screenshot, `.docx`, file kerja): jangan di-commit. Cek dengan `grep -rl "<nama file>" *.html assets/js`. Laporkan ke pengguna bahwa file itu tidak ikut, dan sarankan dipindah ke luar folder proyek.
- Jangan pernah commit `api/config.php` atau file berisi sandi/token.

## 3. Nomor versi CSS/JS (wajib)

`.htaccess` menyimpan `.css`/`.js` di cache browser **1 tahun (immutable)**. Kalau file berikut berubah, naikkan `?v=` miliknya di **semua** `*.html`, bukan hanya halaman yang diedit:

| File berubah | Tag yang dinaikkan |
|---|---|
| `assets/css/style.css` | `style.css?v=` |
| `assets/js/main.js` | `main.js?v=` |
| `assets/js/laporan.js` | `laporan.js?v=` (dipakai `index.html` dan `history-trading.html`) |

Format: `YYYYMMDD` tanggal hari ini. Kalau tanggal itu sudah pernah dipakai, tambah huruf berikutnya (`20261204a`, lalu `b`, dan seterusnya). Contoh:

```bash
sed -i -E 's/(style\.css)\?v=[0-9a-z]+"/\1?v=20261204b"/' *.html
```

Kalau hanya HTML atau data laporan yang berubah, versi tidak perlu dinaikkan. Pastikan juga tiap tag sudah seragam di semua halaman. Kalau belum, seragamkan.

Data laporan (`assets/data/laporan/`): `daftar-bulan.js` diambil ulang tiap 10 menit, dan file bulanan serta CSV memakai `versi` di dalamnya. Kalau ada data laporan baru, pastikan `versi` di `daftar-bulan.js` ikut naik.

CSP melarang atribut `style="..."` dan tag `<style>`. Kalau diff menambah salah satunya, ingatkan pengguna, karena gayanya akan diabaikan browser.

## 4. Commit dan push

```bash
git add -- <file satu per satu>
git commit -F - <<'EOF'
<ringkasan isi update dalam bahasa Indonesia>

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
git push origin main
```

## 5. Pastikan sudah live

Jalankan di background, lalu tunggu notifikasinya (biasanya 15 detik sampai 2 menit):

```bash
for i in $(seq 1 40); do bad=""; for f in *.html assets/css/style.css assets/js/main.js assets/js/laporan.js assets/data/laporan/*; do [ "$(curl -sS --compressed --max-time 20 -A x "https://eadoctor.id/$f?t=$RANDOM$i" | tr -d '\r' | md5sum)" = "$(tr -d '\r' < "$f" | md5sum)" ] || bad="$bad $f"; done; [ -z "$bad" ] && { echo "ALL MATCH after ~$((i*15))s"; exit 0; }; sleep 15; done; echo "BEDA:$bad"; exit 1
```

- Pakai `-A x`. User-Agent mirip Chrome akan menerima halaman anti-bot Hostinger, bukan file aslinya.
- File baru: cek statusnya 200. File yang dihapus: cek statusnya 404.
- Buka halaman yang berubah di browser bawaan, lihat tampilannya, dan cek tidak ada error atau pelanggaran CSP di console.

## 6. Laporan ke pengguna

Singkat dan dalam bahasa Indonesia: nomor commit, apa saja yang berubah, hasil pengecekan live, versi CSS/JS sekarang, dan file yang sengaja tidak ikut di-deploy. Sebutkan juga apa yang tidak sempat dicek.
