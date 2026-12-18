/* Laporan trading EAJO (dibuat 2026-11-29).
   Data per bulan ada di assets/data/laporan/ dan diperbarui lewat perintah /laporan-trading:
     daftar-bulan.js            → window.LAPORAN_EAJO_BULAN = { versi, bulan: ["2026-11", ...] }
     <YYYY-MM>.js               → menambah laporan harian ke window.LAPORAN_EAJO
     laporan-eajo-<YYYY-MM>.csv → unduhan per bulan
   [data-laporan-berjalan] (beranda): 12 kartu kalender (12 bulan terakhir) yang bisa digeser,
     tab per paket; kotak tanggal berisi % profit & profit USD (diganti dari teks berjalan 2026-12-02).
   [data-laporan-riwayat] (history-trading.html): semua bulan, terbaru di atas, + unduhan CSV. */
(function () {
  "use strict";

  var berjalan = document.querySelector("[data-laporan-berjalan]");
  var riwayat = document.querySelector("[data-laporan-riwayat]");
  if (!berjalan && !riwayat) return;

  var DASAR = "assets/data/laporan/";
  var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];
  var BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  var TEMA = { V7: "hijau", V8: "biru", V9: "merah", V10: "ungu", ES: "biru-metal", EC: "merah-metal" };
  /* urutan paket: uji coba V7-V10, lalu produk EA SPECIALIST (ES) dan EA CONSULTANT (EC) (2026-12-18) */
  var URUTAN = { V7: 7, V8: 8, V9: 9, V10: 10, ES: 20, EC: 21 };
  function banding(a, c) { return (URUTAN[a] || 99) - (URUTAN[c] || 99); }

  function muat(src, selesai) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = s.onerror = selesai;
    document.head.appendChild(s);
  }

  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function angka(n, des) {
    return Math.abs(n).toLocaleString("id-ID", { minimumFractionDigits: des, maximumFractionDigits: des });
  }
  function tanda(n) { return n < 0 ? "−" : "+"; }
  function usd(n) { return tanda(n) + angka(n, 2) + " USD"; }
  function persen(n) { return tanda(n) + angka(n, 2) + "%"; }
  function tanggal(iso) {
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return HARI[d.getDay()] + ", " + +p[2] + " " + BULAN_PENDEK[d.getMonth()] + " " + p[0];
  }
  function namaBulan(b) { return BULAN[+b.slice(5, 7) - 1] + " " + b.slice(0, 4); }
  function teksDd(p) {
    if (p.dd == null) return "";
    return (p.ddKira ? "≈ " : "") + usd(p.dd) +
      (p.ddPersen != null ? " (" + persen(p.ddPersen) + ")" : "");
  }
  function teksRp(p) {
    return p.rupiah == null ? "" : "≈ " + (p.rupiah < 0 ? "−" : "") + "Rp " + angka(p.rupiah, 0);
  }

  /* ---------- hasil akhir uji coba & hari "No trade" (2026-12-17) ----------
     REKAP_AKHIR = angka final dari pemilik akun (bukan dihitung dari laporan harian).
     Hari Senin-Jumat yang sudah lewat sejak `mulai` dan tidak punya laporan ditandai "No trade".
     hari = semua hari kerja dari `mulai` s.d. REKAP_SAMPAI, termasuk hari No trade. */
  var REKAP_SAMPAI = "2026-12-17";
  var REKAP_AKHIR = {
    V7: { nama: "V7 PHYSICIAN", modal: 100, mulai: "2026-11-30", hari: 14, profit: 21.35, persen: 21.35 },
    V8: { nama: "V8 SPECIALIST", modal: 400, mulai: "2026-11-27", hari: 15, profit: 101.51, persen: 25.38 },
    V9: { nama: "V9 CONSULTANT", modal: 300, mulai: "2026-11-27", hari: 15, profit: 96.41, persen: 32.14 }
  };
  function isoHariIni() {
    var k = new Date();
    return k.getFullYear() + "-" + ("0" + (k.getMonth() + 1)).slice(-2) + "-" + ("0" + k.getDate()).slice(-2);
  }
  /* dipanggil hanya untuk tanggal yang tidak punya laporan paket tersebut */
  function noTrade(iso, kode) {
    var r = REKAP_AKHIR[kode], p = iso.split("-");
    var wd = new Date(+p[0], +p[1] - 1, +p[2]).getDay();
    return !!r && wd !== 0 && wd !== 6 && iso >= r.mulai && (iso <= REKAP_SAMPAI || iso < isoHariIni());
  }

  function kosong(pesan) {
    var el = berjalan || riwayat;
    el.innerHTML = '<p class="lt-kosong">' + pesan + "</p>";
  }

  /* ---------- kalender laporan (beranda, 2026-12-02; sejak 2026-12-18 hanya EA SPECIALIST) ----------
     Kartu kalender mulai KALENDER_MULAI (13 bulan: Des 2026 - Des 2027). Setelah Des 2027 kalender
     bergeser sendiri: 13 kartu terakhir berakhir di bulan berjalan. Laporan V7/V8/V9 hanya di History Trading.
     digeser seperti kartu produk (window.edGeser dari main.js). Kotak tanggal Senin–Jumat
     berisi % profit dan profit USD untuk paket yang dipilih di tab (sejak 2026-12-02 tanpa % DD). */
  function isoBulan(th, bl) { return th + "-" + (bl < 9 ? "0" : "") + (bl + 1); }
  function persenPendek(n) { return tanda(n) + angka(n, 2) + "%"; }
  function usdPendek(n) { return tanda(n) + "$" + angka(n, 2); }
  var PAKET_KALENDER = { ES: "EA SPECIALIST" }; /* hanya paket ini yang tampil di kalender beranda */
  var KALENDER_MULAI = "2026-12-18", KALENDER_BULAN = 13;

  function isiKalender(b, data, kode, hariIni) {
    var th = +b.slice(0, 4), bl = +b.slice(5, 7) - 1;
    var jumlah = new Date(th, bl + 1, 0).getDate();
    var sel = "", total = 0, totalUsd = 0, n = 0;
    var awal = true;
    for (var t = 1; t <= jumlah; t++) {
      var wd = new Date(th, bl, t).getDay(); /* 0 Minggu … 6 Sabtu */
      if (wd === 0 || wd === 6) continue;
      var iso = b + "-" + (t < 10 ? "0" : "") + t;
      if (awal) { for (var k = 1; k < wd; k++) sel += '<span class="lk-sel lk-sel--kosong"></span>'; awal = false; }
      var p = data[iso] && data[iso][kode];
      if (p) {
        n++; total += p.persen; totalUsd += p.profit;
        var judul = tanggal(iso) + " · " + p.nama + " · Profit " + usd(p.profit) + " (" + persen(p.persen) + ")" +
          (p.dd != null ? " · Drawdown " + teksDd(p) : "");
        sel += '<span class="lk-sel ' + (p.profit < 0 ? "lk-sel--rugi" : "lk-sel--isi") + '" title="' + esc(judul) + '"><i>' + t + "</i>" +
          "<b>" + persenPendek(p.persen) + "</b>" +
          "<small>" + usdPendek(p.profit) + "</small></span>";
      } else if (iso < KALENDER_MULAI) {
        sel += '<span class="lk-sel lk-sel--kosong"></span>';
      } else if (noTrade(iso, kode)) {
        sel += '<span class="lk-sel lk-sel--libur" title="' + esc(tanggal(iso) + " · No trade") + '"><i>' + t + "</i><small>No trade</small></span>";
      } else {
        sel += '<span class="lk-sel' + (iso > hariIni ? " lk-sel--nanti" : "") + '"><i>' + t + "</i></span>";
      }
    }
    var kaki = n
      ? '<div><span>Total profit</span><strong class="' + (total < 0 ? "lk-rugi" : "") + '">' + persenPendek(total) + "</strong></div>" +
        '<div><span>Profit USD</span><strong class="' + (totalUsd < 0 ? "lk-rugi" : "") + '">' + usdPendek(totalUsd) + "</strong></div>" +
        '<div><span>Hari trading</span><strong>' + n + "</strong></div>"
      : '<p class="lk-belum">Belum ada laporan bulan ini.</p>';
    return '<div class="lk-kepala"><h3>' + namaBulan(b) + "</h3>" +
      '<span class="lk-paket ed-tema--' + (TEMA[kode] || "hijau") + '">' + esc(NAMA[kode] || kode) + "</span></div>" +
      '<div class="lk-hari"><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span></div>' +
      '<div class="lk-kisi">' + sel + "</div>" +
      '<div class="lk-kaki">' + kaki + "</div>";
  }

  var NAMA = {};
  function tampilKalender(semua) {
    var data = {};
    semua.forEach(function (h) {
      data[h.tanggal] = {};
      h.paket.forEach(function (p) { if (PAKET_KALENDER[p.kode]) data[h.tanggal][p.kode] = p; });
    });
    var hariIni = isoHariIni();
    var mulai = +KALENDER_MULAI.slice(0, 4) * 12 + +KALENDER_MULAI.slice(5, 7) - 1;
    var kini = +hariIni.slice(0, 4) * 12 + +hariIni.slice(5, 7) - 1;
    var awalBulan = Math.max(mulai, kini - (KALENDER_BULAN - 1));
    var bulan = [];
    for (var i = 0; i < KALENDER_BULAN; i++) {
      var m = awalBulan + i;
      bulan.push(isoBulan(Math.floor(m / 12), m % 12));
    }
    Object.keys(PAKET_KALENDER).forEach(function (k) { NAMA[k] = PAKET_KALENDER[k]; });
    var kode = Object.keys(PAKET_KALENDER).sort(banding);
    var pilih = kode[0];
    /* kalender dibuka di bulan berjalan (bila di luar rentang: kartu pertama/terakhir) */
    var akhirData = hariIni.slice(0, 7);

    berjalan.innerHTML =
      '<div class="lk-tab" role="tablist" aria-label="Pilih paket">' + kode.map(function (k) {
        return '<button type="button" role="tab" class="lk-tab__btn ed-tema--' + (TEMA[k] || "hijau") + '" data-kode="' + k + '" aria-selected="' + (k === pilih) + '">' + esc(NAMA[k]) + "</button>";
      }).join("") + "</div>" +
      '<div class="ed-kisi lk-kisi-kartu">' + bulan.map(function (b) {
        return '<article class="ed-kartu lk-kalender" data-bulan="' + b + '"></article>';
      }).join("") + "</div>";

    var kartuEl = Array.prototype.slice.call(berjalan.querySelectorAll(".lk-kalender"));
    function render() {
      kartuEl.forEach(function (el) { el.innerHTML = isiKalender(el.getAttribute("data-bulan"), data, pilih, hariIni); });
    }
    render();
    berjalan.querySelector(".lk-tab").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-kode]");
      if (!btn) return;
      pilih = btn.getAttribute("data-kode");
      Array.prototype.forEach.call(this.children, function (x) { x.setAttribute("aria-selected", x === btn ? "true" : "false"); });
      render();
    });

    function geser() {
      var awal = akhirData < bulan[0] ? 0 : bulan.indexOf(akhirData);
      window.edGeser(berjalan.querySelector(".lk-kisi-kartu"), {
        label: "Kalender laporan trading. Geser untuk melihat bulan lain.",
        kata: "bulan",
        nama: function (k) { return namaBulan(k.getAttribute("data-bulan")); },
        awal: awal < 0 ? bulan.length - 1 : awal
      });
    }
    if (window.edGeser) geser();
    else document.addEventListener("DOMContentLoaded", function () { if (window.edGeser) geser(); });
  }

  /* ---------- rekap uji coba per EA (beranda, pengumuman 2026-12-17) ----------
     Mengisi [data-laporan-rekap] dengan hasil akhir dari REKAP_AKHIR. */
  function tampilRekap(el, semua) {
    var r = {}, urut = Object.keys(REKAP_AKHIR);
    urut.forEach(function (k) {
      var x = REKAP_AKHIR[k];
      r[k] = { nama: x.nama, modal: x.modal, mulai: x.mulai, n: x.hari, usd: x.profit, pct: x.persen };
    });
    var terbaik = urut.reduce(function (m, k) { return !m || r[k].pct / r[k].n > r[m].pct / r[m].n ? k : m; }, "");
    el.innerHTML = '<table class="lr-tabel"><thead><tr><th scope="col">EA</th><th scope="col">Modal</th><th scope="col">Mulai</th>' +
      '<th scope="col">Hari uji coba riil akun</th><th scope="col">Profit bersih</th><th scope="col">Thd modal</th>' +
      '<th scope="col">Rata-rata/hari</th></tr></thead><tbody>' + urut.map(function (k) {
        var x = r[k];
        return '<tr' + (k === terbaik ? ' class="lr-tabel__final"' : "") + '><th scope="row"><span class="lt-titik ed-tema--' + (TEMA[k] || "hijau") + '"></span>' +
          esc(x.nama) + (k === terbaik ? ' <em>EA final</em>' : "") + "</th>" +
          '<td class="lt-angka">$' + angka(x.modal, 0) + "</td>" +
          "<td>" + tanggal(x.mulai).split(", ")[1] + "</td>" +
          '<td class="lt-angka">' + x.n + " hari</td>" +
          '<td class="lt-angka' + (x.usd < 0 ? " lt-rugi" : " lt-untung") + '">' + usd(x.usd) + "</td>" +
          '<td class="lt-angka">' + persen(x.pct) + "</td>" +
          '<td class="lt-angka">' + persen(x.pct / x.n) + "</td></tr>";
      }).join("") + "</tbody></table>";
    var per = document.querySelector("[data-laporan-periode]");
    var mulai = urut.map(function (k) { return r[k].mulai; }).sort()[0];
    if (per) per.textContent = " (" + tanggal(mulai).split(", ")[1] + " s.d. " + tanggal(REKAP_SAMPAI).split(", ")[1] + ")";
  }

  /* ---------- History Trading ---------- */
  /* laporan satu bulan (urut naik) + baris { noTrade: true } untuk hari tanpa trading */
  function lengkapi(b, hari) {
    var ada = {}, hasil = [];
    hari.forEach(function (h) { ada[h.tanggal] = h; });
    var jumlah = new Date(+b.slice(0, 4), +b.slice(5, 7), 0).getDate();
    for (var t = 1; t <= jumlah; t++) {
      var iso = b + "-" + (t < 10 ? "0" : "") + t;
      var paket = ada[iso] ? ada[iso].paket.slice() : [];
      Object.keys(REKAP_AKHIR).forEach(function (k) {
        if (!paket.some(function (p) { return p.kode === k; }) && noTrade(iso, k))
          paket.push({ kode: k, nama: REKAP_AKHIR[k].nama, noTrade: true });
      });
      paket.sort(function (a, c) { return banding(a.kode, c.kode); });
      if (paket.length) hasil.push({ tanggal: iso, paket: paket });
    }
    return hasil;
  }
  function tampilRiwayat(semua, daftarBulan) {
    riwayat.innerHTML = daftarBulan.slice().reverse().map(function (b) {
      var hari = semua.filter(function (h) { return h.tanggal.slice(0, 7) === b; }).reverse();
      if (!hari.length) return "";
      var total = {};
      var urut = [];
      var baris = "";
      lengkapi(b, hari).reverse().forEach(function (h) {
        h.paket.forEach(function (p, i) {
          var kepala = '<tr class="' + (i === 0 ? "lt-tabel__awal" : "") + '">' +
            (i === 0 ? '<th scope="rowgroup" rowspan="' + h.paket.length + '">' + tanggal(h.tanggal) + "</th>" : "") +
            '<td><span class="lt-titik ed-tema--' + (TEMA[p.kode] || "hijau") + '"></span>' + esc(p.nama) + "</td>";
          if (p.noTrade) { baris += kepala + '<td class="lt-libur" colspan="4">No trade</td></tr>'; return; }
          if (!total[p.kode]) { total[p.kode] = { nama: p.nama, modal: p.modal, profit: 0, n: 0 }; urut.push(p.kode); }
          total[p.kode].profit += p.profit;
          total[p.kode].n++;
          baris += kepala +
            '<td class="lt-angka' + (p.profit < 0 ? " lt-rugi" : " lt-untung") + '">' + usd(p.profit) + "</td>" +
            '<td class="lt-angka">' + persen(p.persen) + "</td>" +
            '<td class="lt-angka">' + (teksRp(p) || "—") + "</td>" +
            '<td class="lt-angka">' + (teksDd(p) || "—") + "</td></tr>";
        });
      });
      urut.sort(banding);
      var ringkas = urut.map(function (k) {
        var t = total[k];
        return '<li class="lt-ringkas__item ed-tema--' + (TEMA[k] || "hijau") + '">' +
          "<span>" + esc(t.nama) + "</span>" +
          "<strong>" + usd(t.profit) + "</strong>" +
          "<small>" + persen(t.profit / t.modal * 100) + " dari modal $" + angka(t.modal, 0) + " · " + t.n + " hari</small></li>";
      }).join("");
      var nama = namaBulan(b);
      return '<section class="lt-bulan" aria-labelledby="lt-' + b + '">' +
        '<div class="lt-bulan__kepala"><div><h2 id="lt-' + b + '">' + nama + "</h2>" +
        "<p>" + hari.length + " hari laporan · total profit per paket bulan ini</p></div>" +
        '<a class="tombol tombol--garis tombol--kecil" href="' + DASAR + "laporan-eajo-" + b + ".csv?v=" + encodeURIComponent((window.LAPORAN_EAJO_BULAN || {}).versi || "") +
        '" download="laporan-eajo-' + b + '.csv">Download CSV</a></div>' +
        '<ul class="lt-ringkas">' + ringkas + "</ul>" +
        '<div class="lt-gulir" role="region" tabindex="0" aria-label="Laporan harian ' + nama + '">' +
        '<table class="lt-tabel"><thead><tr><th scope="col">Tanggal</th><th scope="col">Paket</th>' +
        '<th scope="col">Profit hari ini</th><th scope="col">Thd modal</th><th scope="col">Setara</th>' +
        '<th scope="col">Drawdown tertinggi</th></tr></thead><tbody>' + baris + "</tbody></table></div></section>";
    }).join("");
  }

  /* ---------- muat data ---------- */
  muat(DASAR + "daftar-bulan.js?t=" + Math.floor(Date.now() / 600000), function () {
    var info = window.LAPORAN_EAJO_BULAN;
    if (!info || !info.bulan || !info.bulan.length) return kosong("Laporan trading belum tersedia.");
    var daftar = info.bulan.slice().sort();
    if (!riwayat) daftar = daftar.slice(-12); /* beranda: 12 bulan terakhir (kalender) */
    var sisa = daftar.length;
    window.LAPORAN_EAJO = window.LAPORAN_EAJO || [];
    daftar.forEach(function (b) {
      muat(DASAR + b + ".js?v=" + info.versi, function () {
        if (--sisa) return;
        var semua = window.LAPORAN_EAJO.slice().sort(function (a, c) {
          return a.tanggal < c.tanggal ? -1 : a.tanggal > c.tanggal ? 1 : 0;
        });
        if (!semua.length) return kosong("Laporan trading belum tersedia.");
        if (berjalan) tampilKalender(semua);
        var rekap = document.querySelector("[data-laporan-rekap]");
        if (rekap) tampilRekap(rekap, semua);
        if (riwayat) tampilRiwayat(semua, daftar);
      });
    });
  });
})();
