/* Laporan trading EADOCTOR (dibuat 2026-11-29).
   Data per bulan ada di assets/data/laporan/ dan diperbarui lewat perintah /laporan-trading:
     daftar-bulan.js            → window.LAPORAN_EADOCTOR_BULAN = { versi, bulan: ["2026-11", ...] }
     <YYYY-MM>.js               → menambah laporan harian ke window.LAPORAN_EADOCTOR
     laporan-eadoctor-<YYYY-MM>.csv → unduhan per bulan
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
  var TEMA = { V7: "hijau", V8: "biru", V9: "merah", V10: "ungu" };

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

  function kosong(pesan) {
    var el = berjalan || riwayat;
    el.innerHTML = '<p class="lt-kosong">' + pesan + "</p>";
  }

  /* ---------- kalender laporan (beranda, 2026-12-02) ----------
     12 kartu kalender (12 bulan terakhir, berakhir di bulan berjalan / bulan data terbaru),
     digeser seperti kartu produk (window.edGeser dari main.js). Kotak tanggal Senin–Jumat
     berisi % profit dan profit USD untuk paket yang dipilih di tab (sejak 2026-12-02 tanpa % DD). */
  function isoBulan(th, bl) { return th + "-" + (bl < 9 ? "0" : "") + (bl + 1); }
  function persenPendek(n) { return tanda(n) + angka(n, 2) + "%"; }
  function usdPendek(n) { return tanda(n) + "$" + angka(n, 2); }
  var PAKET_TETAP = { V7: "V7 PHYSICIAN", V8: "V8 SPECIALIST", V9: "V9 CONSULTANT" }; /* tab selalu tampil walau belum ada data */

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
    var data = {}, kodeAda = {};
    semua.forEach(function (h) {
      data[h.tanggal] = {};
      h.paket.forEach(function (p) { data[h.tanggal][p.kode] = p; kodeAda[p.kode] = true; NAMA[p.kode] = p.nama; });
    });
    var kini = new Date();
    var hariIni = kini.getFullYear() + "-" + ("0" + (kini.getMonth() + 1)).slice(-2) + "-" + ("0" + kini.getDate()).slice(-2);
    var akhir = semua[semua.length - 1].tanggal.slice(0, 7);
    if (hariIni.slice(0, 7) > akhir) akhir = hariIni.slice(0, 7);
    var bulan = [];
    for (var i = 11; i >= 0; i--) {
      var d = new Date(+akhir.slice(0, 4), +akhir.slice(5, 7) - 1 - i, 1);
      bulan.push(isoBulan(d.getFullYear(), d.getMonth()));
    }
    Object.keys(PAKET_TETAP).forEach(function (k) { if (!NAMA[k]) NAMA[k] = PAKET_TETAP[k]; });
    var kode = Object.keys(NAMA).sort(function (a, c) {
      return parseInt(a.slice(1), 10) - parseInt(c.slice(1), 10);
    });
    /* tab awal: V8 bila ada datanya, jika tidak paket pertama yang punya data */
    var pilih = kodeAda.V8 ? "V8" : kode.filter(function (k) { return kodeAda[k]; })[0] || kode[0];
    var akhirData = semua[semua.length - 1].tanggal.slice(0, 7);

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
      var awal = bulan.indexOf(akhirData);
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

  /* ---------- History Trading ---------- */
  function tampilRiwayat(semua, daftarBulan) {
    riwayat.innerHTML = daftarBulan.slice().reverse().map(function (b) {
      var hari = semua.filter(function (h) { return h.tanggal.slice(0, 7) === b; }).reverse();
      if (!hari.length) return "";
      var total = {};
      var urut = [];
      var baris = "";
      hari.forEach(function (h) {
        h.paket.forEach(function (p, i) {
          if (!total[p.kode]) { total[p.kode] = { nama: p.nama, modal: p.modal, profit: 0, n: 0 }; urut.push(p.kode); }
          total[p.kode].profit += p.profit;
          total[p.kode].n++;
          baris += '<tr class="' + (i === 0 ? "lt-tabel__awal" : "") + '">' +
            (i === 0 ? '<th scope="rowgroup" rowspan="' + h.paket.length + '">' + tanggal(h.tanggal) + "</th>" : "") +
            '<td><span class="lt-titik ed-tema--' + (TEMA[p.kode] || "hijau") + '"></span>' + esc(p.nama) + "</td>" +
            '<td class="lt-angka' + (p.profit < 0 ? " lt-rugi" : " lt-untung") + '">' + usd(p.profit) + "</td>" +
            '<td class="lt-angka">' + persen(p.persen) + "</td>" +
            '<td class="lt-angka">' + (teksRp(p) || "—") + "</td>" +
            '<td class="lt-angka">' + (teksDd(p) || "—") + "</td></tr>";
        });
      });
      urut.sort(function (a, c) { return parseInt(a.slice(1), 10) - parseInt(c.slice(1), 10); });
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
        '<a class="tombol tombol--garis tombol--kecil" href="' + DASAR + "laporan-eadoctor-" + b + ".csv?v=" + encodeURIComponent((window.LAPORAN_EADOCTOR_BULAN || {}).versi || "") +
        '" download="laporan-eadoctor-' + b + '.csv">Download CSV</a></div>' +
        '<ul class="lt-ringkas">' + ringkas + "</ul>" +
        '<div class="lt-gulir" role="region" tabindex="0" aria-label="Laporan harian ' + nama + '">' +
        '<table class="lt-tabel"><thead><tr><th scope="col">Tanggal</th><th scope="col">Paket</th>' +
        '<th scope="col">Profit hari ini</th><th scope="col">Thd modal</th><th scope="col">Setara</th>' +
        '<th scope="col">Drawdown tertinggi</th></tr></thead><tbody>' + baris + "</tbody></table></div></section>";
    }).join("");
  }

  /* ---------- muat data ---------- */
  muat(DASAR + "daftar-bulan.js?t=" + Math.floor(Date.now() / 600000), function () {
    var info = window.LAPORAN_EADOCTOR_BULAN;
    if (!info || !info.bulan || !info.bulan.length) return kosong("Laporan trading belum tersedia.");
    var daftar = info.bulan.slice().sort();
    if (!riwayat) daftar = daftar.slice(-12); /* beranda: 12 bulan terakhir (kalender) */
    var sisa = daftar.length;
    window.LAPORAN_EADOCTOR = window.LAPORAN_EADOCTOR || [];
    daftar.forEach(function (b) {
      muat(DASAR + b + ".js?v=" + info.versi, function () {
        if (--sisa) return;
        var semua = window.LAPORAN_EADOCTOR.slice().sort(function (a, c) {
          return a.tanggal < c.tanggal ? -1 : a.tanggal > c.tanggal ? 1 : 0;
        });
        if (!semua.length) return kosong("Laporan trading belum tersedia.");
        if (berjalan) tampilKalender(semua);
        if (riwayat) tampilRiwayat(semua, daftar);
      });
    });
  });
})();
