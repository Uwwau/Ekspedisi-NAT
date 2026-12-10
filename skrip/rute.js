// peta loket: daftar lacak kiriman, loket kebuka satu-satu
document.addEventListener('DOMContentLoaded', function () {
    var rute = ambil('rute'), sudahAdaKini = false;
    var kuis = catatanKuis(), nama = namaPemain();

    DAFTAR_LOKET.forEach(function (l, i) {
        var buka = loketTerbuka(i), c = catatanLoket(l.id), beres = !!(c && c.selesai);
        var kini = buka && !beres && !sudahAdaKini;
        if (kini) sudahAdaKini = true;
        var li = bikin('li', 'titik-loket' + (buka ? '' : ' tutup') + (beres ? ' beres' : '') + (kini ? ' kini' : ''));
        var status = beres ? 'Terkirim' : buka ? 'Buka' : 'Tutup';
        li.innerHTML =
            '<span class="perangko" aria-hidden="true">' + (buka ? l.no : ikonCap('gembok')) + '</span>' +
            '<div class="titik-isi">' +
            '<span class="resi-label">Loket ' + l.no + ' · ' + (l.jenis === 'baru' ? 'game baru' : 'dari misi web') + '</span>' +
            '<h2>' + l.judul + '</h2>' +
            '<p>' + l.ringkas + '</p>' +
            (beres ? '<p class="resi-no">skor ' + c.skor + ' · salah ' + c.salah + ' · ' + formatJam(c.detik || 0) + '</p>' : '') +
            gambarBintang(beres ? c.bintang : 0) +
            '</div>' +
            '<div class="titik-aksi"><span class="status-cap">' + status + '</span>' +
            (buka ? '<a class="tombol ' + (beres ? 'tombol-garis' : 'tombol-stempel') + '" href="' + l.file + '">' + ikonCap(beres ? 'ulang' : 'lanjut') + (beres ? ' Main lagi' : ' Masuk') + '</a>'
                : '<span class="tombol tombol-mati" aria-disabled="true">' + ikonCap('gembok') + ' Beresin loket ' + (l.no - 1) + '</span>') +
            '</div>';
        rute.appendChild(li);
    });

    var nBeres = jumlahLoketBeres(), kurang = DAFTAR_LOKET.length - nBeres, kuisBuka = kurang === 0;
    var li = bikin('li', 'titik-loket pusat' + (kuisBuka ? '' : ' tutup') + (kuis ? ' beres' : '') + (kuisBuka && !kuis && !sudahAdaKini ? ' kini' : ''));
    li.innerHTML =
        '<span class="perangko" aria-hidden="true">' + ikonCap(kuisBuka ? 'piala' : 'gembok') + '</span>' +
        '<div class="titik-isi"><span class="resi-label">Kantor pusat</span><h2>Kuis Akhir</h2>' +
        '<p>10 PG + 5 isian, soal diacak, ada pembahasan.</p>' +
        (kuis ? '<p class="resi-no">skor terbaik ' + kuis.skor + '/100</p>' : '') + '</div>' +
        '<div class="titik-aksi"><span class="status-cap">' + (kuis ? 'Lulus' : kuisBuka ? 'Buka' : 'Tutup') + '</span>' +
        (kuisBuka ? '<a class="tombol tombol-stempel" href="hal-kuis.html">' + ikonCap('lanjut') + (kuis ? ' Ulang kuis' : ' Mulai kuis') + '</a>'
            : '<span class="tombol tombol-mati" aria-disabled="true">' + ikonCap('gembok') + ' ' + kurang + ' loket lagi</span>') +
        '</div>';
    rute.appendChild(li);

    ambil('ringkas-skor').innerHTML =
        '<span class="cap-info">' + ikonCap('amplop') + ' Loket <b>' + nBeres + '/6</b></span>' +
        '<span class="cap-info">' + ikonCap('bintang') + ' Bintang <b>' + totalBintang() + '/18</b></span>' +
        '<span class="cap-info">' + ikonCap('piala') + ' Skor total <b>' + totalSkor() + '</b></span>' +
        (nama ? '<span class="cap-info">' + ikonCap('stempel') + ' Kurir <b>' + amankan(nama) + '</b></span>' : '');
});
