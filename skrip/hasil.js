// hasil: rekap per loket, nilai akhir, sertifikat buat dicetak
document.addEventListener('DOMContentLoaded', function () {
    var utama = ambil('utama'), nama = namaPemain(), kuis = catatanKuis();
    var nBeres = jumlahLoketBeres(), bintang = totalBintang();
    var skorLoket = DAFTAR_LOKET.map(function (l) { var c = catatanLoket(l.id); return c && c.selesai ? c.skor : 0; });
    var rataLoket = Math.round(skorLoket.reduce(function (a, b) { return a + b; }, 0) / DAFTAR_LOKET.length);
    var nilaiKuis = kuis ? kuis.skor : 0;
    var akhir = Math.round(0.6 * rataLoket + 0.4 * nilaiKuis);
    var predikat = akhir >= 86 ? 'Sangat Baik' : akhir >= 75 ? 'Baik' : akhir >= 60 ? 'Cukup' : 'Perlu Bimbingan';
    var lengkap = nBeres === DAFTAR_LOKET.length && !!kuis;

    var baris = DAFTAR_LOKET.map(function (l) {
        var c = catatanLoket(l.id), ok = c && c.selesai;
        return '<tr><td>Loket ' + l.no + ': ' + l.judul + (l.jenis === 'baru' ? ' <span class="label-baru">baru</span>' : '') + '</td><td>' + gambarBintang(ok ? c.bintang : 0) + '</td>' +
            '<td>' + (ok ? c.skor : '-') + '</td><td>' + (ok ? c.salah : '-') + '</td><td>' + (ok ? c.bantuan : '-') + '</td><td>' + (ok ? formatJam(c.detik || 0) : '-') + '</td></tr>';
    }).join('');

    var tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    var CAP = '<svg class="cap-sertifikat" viewBox="0 0 120 80" aria-hidden="true"><rect x="4" y="4" width="112" height="72" fill="none" stroke="#a83a2e" stroke-width="4"/><rect x="11" y="11" width="98" height="58" fill="none" stroke="#a83a2e" stroke-width="1.5" stroke-dasharray="4 3"/>' +
        '<text x="60" y="38" text-anchor="middle" font-family="Rockwell, Georgia, serif" font-weight="700" font-size="17" fill="#a83a2e">LULUS</text><text x="60" y="56" text-anchor="middle" font-family="Courier New, monospace" font-weight="700" font-size="10" fill="#a83a2e">NAT · 2026</text></svg>';

    utama.innerHTML =
        '<section class="lembar resi tidak-cetak">' +
        '<div class="resi-kop"><span class="perangko">' + ikonCap('papan') + '</span><div><span class="resi-label">Rekap kurir</span><h2>' + (nama ? amankan(nama) : 'Kurir tanpa nama') + '</h2></div><span class="cap-pos">' + predikat + '</span></div>' +
        '<div class="dua-kolom"><div><p class="nilai-besar" aria-label="Nilai akhir ' + akhir + '">' + akhir + '</p><p>Nilai akhir, predikat <b>' + predikat + '</b></p></div>' +
        '<div class="ringkas-skor"><span class="cap-info">' + ikonCap('amplop') + ' Loket <b>' + nBeres + '/6</b></span><span class="cap-info">' + ikonCap('bintang') + ' Bintang <b>' + bintang + '/18</b></span>' +
        '<span class="cap-info">' + ikonCap('papan') + ' Rata loket <b>' + rataLoket + '</b></span><span class="cap-info">' + ikonCap('piala') + ' Kuis <b>' + (kuis ? nilaiKuis : '-') + '</b></span></div></div>' +
        '<p class="petunjuk">Nilai akhir = 60% rata-rata skor loket + 40% skor kuis. KKM 75.</p>' +
        '<div class="tabel-gulir"><table class="tabel-resi"><thead><tr><th>Bagian</th><th>Bintang</th><th>Skor</th><th>Salah</th><th>Bantuan</th><th>Waktu</th></tr></thead><tbody>' + baris +
        '<tr><td>Kuis akhir (10 PG + 5 isian)</td><td>-</td><td>' + (kuis ? nilaiKuis : '-') + '</td><td colspan="3">' + (kuis ? 'PG ' + kuis.benarPG + '/10 · isian ' + kuis.benarIsian + '/5' : 'belum dikerjakan') + '</td></tr></tbody></table></div></section>' +
        (lengkap
            ? '<div class="deret-tombol tidak-cetak" style="justify-content:center"><button type="button" class="tombol tombol-stempel" id="tbl-cetak">' + ikonCap('cetak') + ' Cetak sertifikat</button><a class="tombol tombol-garis" href="hal-peta.html">' + ikonCap('peta') + ' Peta</a></div>' +
            '<section class="sertifikat" id="sertifikat" aria-label="Sertifikat"><div class="sertifikat-dalam">' + CAP +
            '<p class="sertifikat-kop">EKSPEDISI NAT · MEDIA BELAJAR XI TKJ</p><h2>Sertifikat Kurir NAT</h2><p>diberikan kepada</p>' +
            '<div class="nama-pemain" id="nama-sertifikat">' + amankan(nama || 'Pemain') + '</div>' +
            '<p>yang sudah menyelesaikan 6 loket dan kuis akhir materi <b>NAT dan Internet Gateway pada MikroTik</b><br>dengan nilai akhir <b>' + akhir + '</b> (predikat <b>' + predikat + '</b>) dan <b>' + bintang + ' dari 18 bintang</b>.</p>' +
            '<div class="ttd"><div>Diterbitkan ' + tgl + '</div><div>Rifat Saifulloh<br><span class="petunjuk">pembuat media</span></div></div></div></section>'
            : '<section class="lembar"><h2>' + ikonCap('gembok', 'ikon') + ' Sertifikat belum bisa dicetak</h2><p>Sertifikat muncul kalau 6 loket dan kuis akhir sudah beres. Masih kurang: ' +
            (nBeres < 6 ? (6 - nBeres) + ' loket' : '') + (nBeres < 6 && !kuis ? ' dan ' : '') + (!kuis ? 'kuis akhir' : '') + '.</p>' +
            '<div class="deret-tombol"><a class="tombol tombol-stempel" href="hal-peta.html">' + ikonCap('peta') + ' Lanjut di peta</a></div></section>');

    var c = ambil('tbl-cetak');
    if (c) c.addEventListener('click', function () { window.print(); });
});
