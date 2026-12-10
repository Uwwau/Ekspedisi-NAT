// halaman depan: ban berjalan, formulir nama, menu
document.addEventListener('DOMContentLoaded', function () {

    function tampilNama() {
        var nama = namaPemain();
        ambil('kotak-nama').hidden = !!nama;
        ambil('kotak-sapa').hidden = !nama;
        if (nama) {
            ambil('nama-tampil').textContent = nama;
            var n = jumlahLoketBeres();
            ambil('ringkas').textContent = n ? n + ' dari 6 loket beres, ' + totalBintang() + ' bintang.' : 'Belum ada loket yang beres.';
        }
    }

    ambil('form-nama').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = ambil('isi-nama').value.replace(/\s+/g, ' ').trim();
        if (v.length < 2) {
            ambil('pesan-nama').textContent = 'Nama minimal 2 huruf.';
            bunyikan('salah');
            return;
        }
        simpanNama(v);
        bunyikan('cap');
        tampilNama();
        bacakan('Nama disimpan. Selamat bertugas, ' + v + '.');
        ambil('tbl-mulai').focus();
    });

    ambil('tbl-ganti-nama').addEventListener('click', function () {
        ambil('kotak-nama').hidden = false;
        ambil('isi-nama').value = namaPemain();
        ambil('isi-nama').focus();
    });

    // belum isi nama? tahan dulu
    ambil('tbl-mulai').addEventListener('click', function (e) {
        if (!namaPemain()) {
            e.preventDefault();
            ambil('pesan-nama').textContent = 'Isi nama dulu ya, buat sertifikat.';
            ambil('isi-nama').focus();
            bunyikan('salah');
        }
    });

    // --- ban berjalan ---
    var adegan = ambil('adegan'), amplop = ambil('amplop-beranda'), cap = ambil('cap-beranda');
    var lengan = ambil('lengan-cap'), labelAsal = ambil('label-asal'), sedangJalan = false;

    function capAmplop() {
        if (sedangJalan) return;
        sedangJalan = true;
        // lengan stempel turun... dok!
        gerakkan(180, function (t) { lengan.setAttribute('transform', 'translate(0 ' + (34 * t) + ')'); })
            .then(function () {
                bunyikan('cap');
                labelAsal.textContent = 'dari 10.10.10.11';
                return gerakkan(220, function (t) {
                    cap.setAttribute('opacity', String(0.85 * t));
                    cap.setAttribute('transform', 'translate(380 150) rotate(-7) scale(' + (1.6 - 0.6 * t) + ')');
                });
            })
            .then(function () { return gerakkan(200, function (t) { lengan.setAttribute('transform', 'translate(0 ' + (34 * (1 - t)) + ')'); }); })
            .then(function () { return tunggu(700); })
            .then(function () { return gerakkan(900, function (t) { amplop.setAttribute('transform', 'translate(' + (220 * t) + ' 0)'); }); })
            .then(function () { return tunggu(500); })
            .then(function () {
                amplop.setAttribute('transform', 'translate(0 0)');
                cap.setAttribute('opacity', '0');
                labelAsal.textContent = 'dari 192.168.10.11';
                sedangJalan = false;
            });
        ambil('sapa').textContent = 'Dok! Alamat pengirim diganti alamat WAN 10.10.10.11. Itu kerjaan NAT.';
    }

    function tarikTuas() {
        var berhenti = adegan.classList.toggle('ban-berhenti');
        ambil('tuas-ban').setAttribute('aria-pressed', String(berhenti));
        ambil('gagang').setAttribute('transform', berhenti ? 'rotate(40 690 214)' : 'rotate(0 690 214)');
        bunyikan('klik');
        ambil('sapa').textContent = berhenti ? 'Ban berhenti. Paket antre di loket.' : 'Ban jalan lagi. Tiap paket dicatat di buku tamu router.';
    }

    [['amplop-beranda', capAmplop], ['tuas-ban', tarikTuas]].forEach(function (x) {
        var el = ambil(x[0]);
        el.addEventListener('click', x[1]);
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); x[1](); }
        });
    });

    tampilNama();
});
