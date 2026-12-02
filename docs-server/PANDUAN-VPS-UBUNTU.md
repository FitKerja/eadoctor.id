# Panduan pengamanan VPS Ubuntu (referensi)

> Saat ini eadoctor.id berjalan di **Hostinger shared hosting**, jadi langkah di bawah **belum perlu**. Firewall, SSH, dan update server diurus Hostinger. Simpan panduan ini untuk saat situs pindah ke VPS (Ubuntu 22.04/24.04).
> Jalankan perintah satu per satu. Jangan tutup sesi SSH lama sebelum login baru terbukti berhasil.

## 1. Pengguna non-root + SSH key

Di komputer Anda (bukan di server):

```bash
ssh-keygen -t ed25519 -C "eadoctor-vps"
ssh-copy-id -i ~/.ssh/id_ed25519.pub root@ALAMAT_SERVER
```

Di server:

```bash
adduser admin
usermod -aG sudo admin
rsync --archive --chown=admin:admin ~/.ssh /home/admin
```

Uji di jendela terminal baru: `ssh admin@ALAMAT_SERVER`. Lanjutkan hanya jika berhasil.

## 2. Kunci konfigurasi SSH

`sudo nano /etc/ssh/sshd_config.d/99-eadoctor.conf`:

```
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowUsers admin
```

```bash
sudo sshd -t && sudo systemctl reload ssh
```

## 3. Firewall (ufw): hanya SSH, 80, 443

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose
```

Bila memakai Cloudflare proxy, port 80/443 sebaiknya hanya menerima IP Cloudflare (daftar: https://www.cloudflare.com/ips/).

## 4. fail2ban

```bash
sudo apt update && sudo apt install -y fail2ban
```

`sudo nano /etc/fail2ban/jail.local`:

```ini
[DEFAULT]
bantime  = 1h
findtime = 10m
maxretry = 5
backend  = systemd

[sshd]
enabled = true

[nginx-limit-req]
enabled  = true
logpath  = /var/log/nginx/error.log
maxretry = 10

[nginx-botsearch]
enabled = true
logpath = /var/log/nginx/access.log
```

```bash
sudo systemctl enable --now fail2ban
sudo fail2ban-client status
```

## 5. Update keamanan otomatis

```bash
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure --priority=low unattended-upgrades   # pilih "Yes"
```

Cek: `cat /etc/apt/apt.conf.d/20auto-upgrades` harus berisi `Update-Package-Lists "1"` dan `Unattended-Upgrade "1"`.

## 6. Nginx + HTTPS

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

Lalu pasang `nginx-eadoctor.conf` (petunjuk ada di bagian atas file itu).

## 7. PHP & MySQL (hanya bila api/daftar.php diaktifkan)

- `sudo apt install -y php8.3-fpm php8.3-mysql php8.3-mbstring mariadb-server`
- `sudo mysql_secure_installation`
- Buat user database khusus dengan hak hanya `SELECT, INSERT` pada database eadoctor, jangan pakai root.
- `config.php` diletakkan dengan izin `chmod 640`, pemilik `www-data`.
- Di `/etc/php/8.3/fpm/php.ini`: `display_errors = Off`, `expose_php = Off`, `log_errors = On`.

## 8. Deploy

Ganti deploy FTP dengan SSH/rsync memakai key khusus deploy (disimpan di GitHub Secrets), dan jangan aktifkan layanan FTP di VPS.
