document.addEventListener('DOMContentLoaded', function () {
    var $ = ambil;

    // tab (panah kiri/kanan untuk pindah tab)
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    function pilihTab(t, fokus) {
        tabs.forEach(function (x) {
            var aktif = x === t;
            x.setAttribute('aria-selected', String(aktif)); x.tabIndex = aktif ? 0 : -1;
            $(x.getAttribute('aria-controls')).hidden = !aktif;
        });
        if (fokus) t.focus();
        if (t.id === 'tab-2' && !diorama) siapkanPanggung();
    }
    tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { pilihTab(t); bunyikan('klik'); });
        t.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') pilihTab(tabs[(i + 1) % tabs.length], true);
            if (e.key === 'ArrowLeft') pilihTab(tabs[(i - 1 + tabs.length) % tabs.length], true);
        });
    });

    // kartu bolak-balik
    document.addEventListener('click', function (e) {
        var k = e.target.closest('.kartu-balik'); if (!k) return;
        k.setAttribute('aria-pressed', String(k.getAttribute('aria-pressed') !== 'true')); bunyikan('klik');
    });

    // akordion
    document.querySelectorAll('.akordion-tombol').forEach(function (b) {
        b.addEventListener('click', function () {
            var buka = b.getAttribute('aria-expanded') !== 'true';
            b.setAttribute('aria-expanded', String(buka)); $(b.getAttribute('aria-controls')).hidden = !buka; bunyikan('klik');
        });
    });

    // pengecek IP privat/publik
    $('form-cek-ip').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = $('cek-ip').value.trim(), m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(v), out = $('hasil-cek-ip');
        if (!m || m.slice(1).some(function (o) { return Number(o) > 255; })) { kasihTanggapan(out, 'salah', 'Tulis alamat IPv4 yang valid, misalnya 192.168.10.11.'); return; }
        var a = Number(m[1]), b = Number(m[2]), rentang = null;
        if (a === 10) rentang = '10.0.0.0/8';
        else if (a === 172 && b >= 16 && b <= 31) rentang = '172.16.0.0/12';
        else if (a === 192 && b === 168) rentang = '192.168.0.0/16';
        if (rentang) kasihTanggapan(out, 'benar', '<b>' + amankan(v) + '</b> adalah IP <b>privat</b> (rentang ' + rentang + '). Butuh NAT untuk ke internet.');
        else kasihTanggapan(out, 'info', '<b>' + amankan(v) + '</b> bukan rentang RFC 1918, jadi termasuk alamat <b>publik</b> (atau alamat khusus lain).');
        bunyikan('klik');
    });

    // diagram perjalanan paket
    var diorama = null, jalan = false;
    function siapkanPanggung() {
        diorama = bikinDiorama($('pg-materi'), {
            lebar: 700, tinggi: 180, alt: 'PC, router NAT, dan server 8.8.8.8',
            simpul: [
                { id: 'pc', x: 80, y: 90, jenis: 'pc', label: 'PC', sub: '192.168.10.11' },
                { id: 'rk', x: 350, y: 90, jenis: 'router', label: 'Router', sub: 'WAN 10.10.10.11' },
                { id: 'net', x: 620, y: 90, jenis: 'awan', label: 'Server', sub: '8.8.8.8' }
            ],
            kabel: [['pc', 'rk', 'LAN'], ['rk', 'net', 'WAN / internet']],
            hp: { lebar: 380, tinggi: 330, pos: { pc: [90, 70], rk: [290, 160], net: [90, 260] } },
            klik: function (id) {
                var langkah = { pc: 0, rk: 1, net: 2, paket: 3 }[id];
                if (langkah != null) sorot(langkah);
            }
        });
    }
    function sorot(i) {
        document.querySelectorAll('#langkah-materi li').forEach(function (li, k) { li.classList.toggle('aktif', k === i); });
    }
    $('tbl-putar-materi').addEventListener('click', function () {
        if (jalan) return; jalan = true;
        if (!diorama) siapkanPanggung();
        var pg = diorama; pg.bersih();
        sorot(0); pg.paketDi('pc', 'dari 192.168.10.11');
        pg.kirim('rk', 900)
            .then(function () { sorot(1); return pg.cap('rk', 'NAT'); })
            .then(function () { pg.label('dari 10.10.10.11', 'nat'); return pg.kirim('net', 900); })
            .then(function () { sorot(2); pg.tandai('net', 'sampai'); pg.label('ke 10.10.10.11', 'balas'); return tunggu(900); })
            .then(function () { return pg.kirim('rk', 900); })
            .then(function () { sorot(3); return pg.cap('rk', 'CEK'); })
            .then(function () { pg.label('ke 192.168.10.11', 'balas'); return pg.kirim('pc', 900); })
            .then(function () { pg.tandai('pc', 'sampai'); jalan = false; bunyikan('benar'); });
    });
});
