/* Laporan trading EAJO (dibuat 2026-11-29).
   Data per bulan ada di assets/data/laporan/ dan diperbarui lewat perintah /laporan-trading:
     daftar-bulan.js            → window.LAPORAN_EAJO_BULAN = { versi, bulan: ["2026-11", ...] }
     <YYYY-MM>.js               → menambah laporan harian ke window.LAPORAN_EAJO
     laporan-eajo-<YYYY-MM>.csv → unduhan per bulan
   [data-laporan-berjalan] (beranda): satu baris kartu berjalan per paket, hanya laporan ≤ 30 hari terakhir.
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
  function mundur(iso, hari) {
    var p = iso.split("-");
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] - hari));
    return d.toISOString().slice(0, 10);
  }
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

  /* ---------- kartu laporan (beranda) ---------- */
  function kartu(hari, p) {
    var rugi = p.profit < 0;
    var rinci = '<li><span>Terhadap modal $' + angka(p.modal, 0) + "</span><b>" + persen(p.persen) + "</b></li>";
    if (p.rupiah != null) rinci += "<li><span>Setara</span><b>" + teksRp(p) + "</b></li>";
    if (p.dd != null) rinci += "<li><span>Drawdown tertinggi</span><b>" + teksDd(p) + "</b></li>";
    return '<article class="lt-kartu ed-tema--' + (TEMA[p.kode] || "hijau") + '">' +
      '<div class="lt-kartu__kepala"><span class="lt-kartu__paket">' + esc(p.nama) + "</span>" +
      '<time datetime="' + hari.tanggal + '">' + tanggal(hari.tanggal) + "</time></div>" +
      '<p class="lt-kartu__profit' + (rugi ? " lt-kartu__profit--rugi" : "") + '"><small>' +
      (rugi ? "Rugi" : "Profit") + " hari ini</small><strong>" + usd(p.profit) + "</strong></p>" +
      '<ul class="lt-kartu__rinci">' + rinci + "</ul></article>";
  }

  /* Satu baris per paket (V7, V8, V9, V10), arah berselang-seling.
     Paket tanpa laporan dalam 30 hari terakhir tidak mendapat baris. */
  function tampilBerjalan(semua) {
    var batas = mundur(semua[semua.length - 1].tanggal, 30);
    var perPaket = {};
    semua.slice().reverse().forEach(function (h) {
      if (h.tanggal < batas) return;
      h.paket.forEach(function (p) { (perPaket[p.kode] = perPaket[p.kode] || []).push(kartu(h, p)); });
    });
    var kode = Object.keys(perPaket).sort(function (a, c) {
      return parseInt(a.slice(1), 10) - parseInt(c.slice(1), 10);
    });

    berjalan.innerHTML = "";
    kode.forEach(function (k, i) {
      var j = document.createElement("div");
      j.className = "lt-baris" + (i % 2 ? " lt-baris--balik" : "");
      berjalan.appendChild(j);
      var grup = document.createElement("div");
      grup.className = "lt-isi";
      grup.innerHTML = perPaket[k].join("");
      j.appendChild(grup);
      /* ulangi isi sampai melebihi lebar layar, lalu gandakan satu grup agar geseran -50% mulus */
      var asli = Array.prototype.slice.call(grup.children);
      var n = 0;
      while (grup.scrollWidth < berjalan.clientWidth * 1.1 && n++ < 12) {
        asli.forEach(function (el) {
          var c = el.cloneNode(true);
          c.setAttribute("aria-hidden", "true");
          grup.appendChild(c);
        });
      }
      var kembar = grup.cloneNode(true);
      kembar.setAttribute("aria-hidden", "true");
      j.appendChild(kembar);
      /* kecepatan tetap ±35px/detik */
      j.style.setProperty("--lt-durasi", Math.max(25, Math.round(grup.scrollWidth / 35)) + "s");
    });
    berjalan.classList.add("lt-siap");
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
    if (!riwayat) daftar = daftar.slice(-2); /* beranda cukup 2 bulan terakhir */
    var sisa = daftar.length;
    window.LAPORAN_EAJO = window.LAPORAN_EAJO || [];
    daftar.forEach(function (b) {
      muat(DASAR + b + ".js?v=" + info.versi, function () {
        if (--sisa) return;
        var semua = window.LAPORAN_EAJO.slice().sort(function (a, c) {
          return a.tanggal < c.tanggal ? -1 : a.tanggal > c.tanggal ? 1 : 0;
        });
        if (!semua.length) return kosong("Laporan trading belum tersedia.");
        if (berjalan) tampilBerjalan(semua);
        if (riwayat) tampilRiwayat(semua, daftar);
      });
    });
  });
})();
