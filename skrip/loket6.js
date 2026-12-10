(function () {
    var esc = amankan;

    // jalur simpul: lan - pl (pos LAN) - rk - pw (pos WAN) - luar
    function topo(lan, luar) {
        return {
            lebar: 780, tinggi: 190, alt: 'Jalur paket dari ' + lan.label + ' melewati router ke ' + luar.label,
            simpul: [
                { id: 'lan', x: 60, y: 92, jenis: lan.jenis, label: lan.label, sub: lan.sub },
                { id: 'pl', x: 220, y: 92, jenis: 'pos', label: 'Pos LAN', sub: 'ether2' },
                { id: 'rk', x: 390, y: 92, jenis: 'router', label: 'R-Kelompok', sub: '' },
                { id: 'pw', x: 560, y: 92, jenis: 'pos', label: 'Pos WAN', sub: 'ether1' },
                { id: 'luar', x: 720, y: 92, jenis: luar.jenis, label: luar.label, sub: luar.sub }
            ],
            kabel: [['lan', 'pl'], ['pl', 'rk'], ['rk', 'pw'], ['pw', 'luar']],
            hp: { lebar: 380, tinggi: 410, pos: { lan: [80, 55], pl: [300, 55], rk: [300, 205], pw: [80, 205], luar: [80, 350] } }
        };
    }

    var RUTE = [
        {
            judul: 'Rute A: PC membuka situs (srcnat masquerade)',
            cerita: 'PC <code>192.168.10.11</code> membuka situs <code>https://103.10.20.1</code> memakai port asal <code>51544</code>. Router memakai <span class="mono">srcnat out-interface=ether1 action=masquerade</span>, WAN <code>10.10.10.11</code>.',
            lan: { jenis: 'pc', label: 'PC .11', sub: '192.168.10.11' }, luar: { jenis: 'awan', label: 'Server web', sub: '103.10.20.1' },
            mulai: 'lan', aturan: 'srcnat out-interface=ether1 action=masquerade (WAN 10.10.10.11)',
            pos: [
                { nama: 'Pergi · Pos LAN', jalan: ['pl'], o: ['192.168.10.11:51544 → 103.10.20.1:443', '10.10.10.11:51544 → 103.10.20.1:443', '192.168.10.11:51544 → 10.10.10.11:443', '192.168.10.1:51544 → 103.10.20.1:443'], b: 0,
                    j: 'Sebelum sampai router, amplop masih memakai alamat asli PC.', ho: { 1: 'Amplop belum melewati router, jadi belum diterjemahkan.' }, h: 'Di kabel LAN, paket belum disentuh router.', ubah: 'belum ada' },
                { nama: 'Pergi · Pos WAN', jalan: ['rk', 'pw'], cap: 'NAT', o: ['10.10.10.11:51544 → 103.10.20.1:443', '192.168.10.11:51544 → 103.10.20.1:443', '10.10.10.11:51544 → 192.168.10.11:443', '10.10.10.1:51544 → 103.10.20.1:443'], b: 0,
                    j: 'Masquerade mengganti alamat asal dengan IP ether1. Port 51544 tidak bentrok, jadi tetap.', ho: { 1: 'Itu tanpa NAT. Balasannya nanti tidak bisa pulang.', 3: '10.10.10.1 adalah R-ISP, bukan alamat router kita.' }, h: 'srcnat mengubah alamat asal saja.', ubah: 'alamat asal' },
                { nama: 'Pulang · Pos WAN', jalan: ['luar', 'pw'], kelas: 'balas', o: ['103.10.20.1:443 → 10.10.10.11:51544', '103.10.20.1:443 → 192.168.10.11:51544', '10.10.10.11:51544 → 103.10.20.1:443', '103.10.20.1:51544 → 10.10.10.11:443'], b: 0,
                    j: 'Server membalas ke alamat yang ia lihat: 10.10.10.11:51544. Asal dan tujuan bertukar tempat.', ho: { 1: 'Server tidak pernah melihat alamat privat PC.', 2: 'Itu arah pergi. Pada balasan, asal dan tujuan bertukar.' }, h: 'Balasan: asal dan tujuan bertukar tempat.', ubah: 'balasan (asal dan tujuan bertukar)' },
                { nama: 'Pulang · Pos LAN', jalan: ['rk', 'pl'], cap: 'CEK', kelas: 'balas', o: ['103.10.20.1:443 → 192.168.10.11:51544', '10.10.10.11:443 → 192.168.10.11:51544', '103.10.20.1:443 → 10.10.10.11:51544', '103.10.20.1:443 → 192.168.10.1:51544'], b: 0,
                    j: 'Router mencocokkan dengan connection tracking dan mengembalikan alamat tujuan ke PC. Alamat asal (server) tidak diubah.', ho: { 1: 'Pada srcnat, alamat asal balasan (server) tidak diubah.', 2: 'Router sudah mengembalikan tujuannya sebelum masuk ke LAN.' }, h: 'Kebalikan dari pos WAN saat pergi.', ubah: 'alamat tujuan (dikembalikan)' }
            ]
        },
        {
            judul: 'Rute B: tamu membuka web server (dstnat)',
            cerita: 'Laptop penguji <code>10.10.10.200</code> (port asal <code>50123</code>) membuka <code>http://10.10.10.11:8080</code>. Router punya aturan <span class="mono">dstnat in-interface=ether1 tcp dst-port=8080 → 192.168.10.100:80</span>.',
            lan: { jenis: 'server', label: 'Server .100', sub: '192.168.10.100' }, luar: { jenis: 'laptop', label: 'Penguji', sub: '10.10.10.200' },
            mulai: 'luar', aturan: 'dstnat in-interface=ether1 protocol=tcp dst-port=8080 action=dst-nat to-addresses=192.168.10.100 to-ports=80',
            pos: [
                { nama: 'Pergi · Pos WAN', jalan: ['pw'], o: ['10.10.10.200:50123 → 10.10.10.11:8080', '10.10.10.200:50123 → 192.168.10.100:80', '10.10.10.11:50123 → 10.10.10.200:8080', '10.10.10.200:8080 → 10.10.10.11:50123'], b: 0,
                    j: 'Penguji hanya tahu alamat WAN router dan port 8080.', ho: { 1: 'Penguji tidak tahu alamat server di LAN. Terjemahan baru terjadi di router.' }, h: 'Penguji menulis alamat apa di browsernya?', ubah: 'belum ada' },
                { nama: 'Pergi · Pos LAN', jalan: ['rk', 'pl'], cap: 'DST', kelas: 'nat', o: ['10.10.10.200:50123 → 192.168.10.100:80', '10.10.10.11:50123 → 192.168.10.100:80', '10.10.10.200:50123 → 10.10.10.11:8080', '10.10.10.200:50123 → 192.168.10.100:8080'], b: 0,
                    j: 'dst-nat mengganti alamat dan port tujuan menjadi 192.168.10.100:80. Alamat asal (penguji) tetap.', ho: { 1: 'dstnat tidak mengubah alamat asal.', 3: 'to-ports=80, jadi port tujuan juga diganti.' }, h: 'dstnat hanya mengubah tujuan: alamat dan port.', ubah: 'alamat dan port tujuan' },
                { nama: 'Pulang · Pos LAN', jalan: ['lan', 'pl'], kelas: 'balas', o: ['192.168.10.100:80 → 10.10.10.200:50123', '192.168.10.100:80 → 10.10.10.11:50123', '10.10.10.11:8080 → 10.10.10.200:50123', '192.168.10.100:8080 → 10.10.10.200:50123'], b: 0,
                    j: 'Server membalas ke alamat asal yang ia lihat (penguji) lewat gateway-nya, yaitu router.', ho: { 2: 'Balasan belum melewati router, jadi masih memakai alamat server.' }, h: 'Server melihat permintaan datang dari siapa?', ubah: 'balasan (asal dan tujuan bertukar)' },
                { nama: 'Pulang · Pos WAN', jalan: ['rk', 'pw'], cap: 'CEK', kelas: 'balas', o: ['10.10.10.11:8080 → 10.10.10.200:50123', '192.168.10.100:80 → 10.10.10.200:50123', '10.10.10.11:80 → 10.10.10.200:50123', '10.10.10.11:8080 → 10.10.10.200:8080'], b: 0,
                    j: 'Router membalik terjemahan: asal balasan dikembalikan ke 10.10.10.11:8080, persis alamat yang dibuka penguji.', ho: { 1: 'Penguji tidak pernah menghubungi 192.168.10.100, jadi balasan seperti ini akan ditolaknya.' }, h: 'Balasan harus tampak datang dari alamat yang dibuka penguji.', ubah: 'alamat dan port asal (dikembalikan)' }
            ]
        },
        {
            judul: 'Rute C: src-nat statis dan port bentrok',
            cerita: 'WAN sekolah statis, jadi aturannya <span class="mono">srcnat src-address=192.168.10.0/24 out-interface=ether1 action=src-nat to-addresses=10.10.10.11</span>. Buku tamu sudah berisi koneksi PC .11: <code>10.10.10.11:51000 → 8.8.8.8:53</code>. Sekarang PC <code>192.168.10.13</code> juga bertanya DNS dari port <code>51000</code>.',
            lan: { jenis: 'pc', label: 'PC .13', sub: '192.168.10.13' }, luar: { jenis: 'awan', label: 'DNS Google', sub: '8.8.8.8' },
            mulai: 'lan', aturan: 'srcnat src-address=192.168.10.0/24 out-interface=ether1 action=src-nat to-addresses=10.10.10.11',
            pos: [
                { nama: 'Pergi · Pos LAN', jalan: ['pl'], o: ['192.168.10.13:51000 → 8.8.8.8:53', '10.10.10.11:62001 → 8.8.8.8:53', '192.168.10.13:53 → 8.8.8.8:51000', '192.168.10.11:51000 → 8.8.8.8:53'], b: 0,
                    j: 'Alamat asli PC .13 dengan port asal 51000 ke DNS port 53.', ho: { 3: 'Itu PC .11, bukan PC .13.' }, h: 'Belum lewat router.', ubah: 'belum ada' },
                { nama: 'Pergi · Pos WAN', jalan: ['rk', 'pw'], cap: 'NAT', kelas: 'nat', o: ['10.10.10.11:62001 → 8.8.8.8:53', '10.10.10.11:51000 → 8.8.8.8:53', '10.10.10.13:51000 → 8.8.8.8:53', '192.168.10.13:62001 → 8.8.8.8:53'], b: 0,
                    j: 'to-addresses tetap 10.10.10.11, tetapi 10.10.10.11:51000 ke 8.8.8.8:53 sudah dipakai PC .11, jadi router memilih port lain (misalnya 62001).', ho: { 1: 'Kombinasi ini sudah dipakai PC .11. Balasannya akan tertukar!', 2: 'src-nat memakai alamat to-addresses, yaitu 10.10.10.11.' }, h: 'Lihat buku tamu: kombinasi alamat, port, dan tujuan tidak boleh kembar.', ubah: 'alamat asal + port asal (bentrok)' },
                { nama: 'Pulang · Pos WAN', jalan: ['luar', 'pw'], kelas: 'balas', o: ['8.8.8.8:53 → 10.10.10.11:62001', '8.8.8.8:53 → 10.10.10.11:51000', '8.8.8.8:53 → 192.168.10.13:51000', '8.8.8.8:62001 → 10.10.10.11:53'], b: 0,
                    j: 'DNS Google membalas ke port yang ia lihat, 62001.', ho: { 1: 'Port 51000 milik koneksi PC .11.' }, h: 'Server membalas ke alamat:port asal yang ia terima.', ubah: 'balasan (asal dan tujuan bertukar)' },
                { nama: 'Pulang · Pos LAN', jalan: ['rk', 'pl'], cap: 'CEK', kelas: 'balas', o: ['8.8.8.8:53 → 192.168.10.13:51000', '8.8.8.8:53 → 192.168.10.13:62001', '8.8.8.8:53 → 192.168.10.11:51000', '10.10.10.11:53 → 192.168.10.13:51000'], b: 0,
                    j: 'Router mengembalikan alamat dan port tujuan ke milik PC .13 (51000). PC tidak pernah tahu soal port 62001.', ho: { 1: 'Port pengganti juga dikembalikan ke port asli PC.' }, h: 'PC .13 menunggu balasan di port aslinya.', ubah: 'alamat + port tujuan (dikembalikan)' }
            ]
        }
    ];

    function buatRute(r) {
        return function (wadah, api) {
            wadah.innerHTML = '<p>' + r.cerita + '</p><div class="diorama" id="pg6"></div><p class="kartu-paket" id="kp6" aria-live="polite">Klik amplop untuk membaca labelnya. Klik router untuk melihat aturannya.</p>' +
                '<div class="tabel-gulir"><table class="tabel-resi"><caption class="sr-only">Manifes perjalanan</caption><thead><tr><th>Pos</th><th>Label amplop (src → dst)</th><th>Yang berubah</th></tr></thead><tbody id="manifes"><tr><td colspan="3">belum ada catatan</td></tr></tbody></table></div><div id="soal6"></div>';
            var label = '';
            var pg = bikinDiorama(ambil('pg6'), Object.assign(topo(r.lan, r.luar), {
                klik: function (id) {
                    var kp = ambil('kp6');
                    if (id === 'paket') kp.textContent = label ? 'Label amplop: ' + label : 'Amplop belum berangkat.';
                    else if (id === 'rk') kp.innerHTML = 'Aturan router: <span class="mono">' + r.aturan + '</span>';
                    else if (id === 'pl' || id === 'pw') kp.textContent = (id === 'pl' ? 'Pos LAN: di kabel antara LAN dan ether2.' : 'Pos WAN: di kabel antara ether1 dan jaringan luar.');
                    else kp.textContent = (id === 'lan' ? r.lan.label + ' ' + r.lan.sub : r.luar.label + ' ' + r.luar.sub);
                }
            }));
            pg.paketDi(r.mulai, '');
            var ke = 0;
            function soalBerikut() {
                var ps = r.pos[ke];
                if (!ps) {
                    var p0 = r.mulai === 'lan' ? pg.kirim('lan', 600) : pg.kirim('luar', 600);
                    p0.then(function () { pg.tandai(r.mulai, 'sampai'); ambil('kp6').textContent = 'Paket pulang dengan selamat. Rute selesai!'; api.selesai(); });
                    return;
                }
                var wad = bikin('div'); ambil('soal6').appendChild(wad);
                var blok = tanyaPilihan(wad, { s: '<b>' + ps.nama + '.</b> Label amplop di pos ini adalah…', o: ps.o.map(function (x) { return '<span class="mono">' + x + '</span>'; }), b: ps.b, j: ps.j, h: ps.h, ho: ps.ho }, api, function () {
                    // amplop berjalan ke pos, cap di router bila melewatinya
                    var p = Promise.resolve();
                    ps.jalan.forEach(function (n) {
                        p = p.then(function () { return pg.kirim(n, 650); }).then(function () { if (n === 'rk' && ps.cap) return pg.cap('rk', ps.cap); });
                    });
                    p.then(function () {
                        label = ps.o[ps.b];
                        pg.label(label.replace(' → ', '→'), ps.kelas || (ke === 1 && r.mulai === 'lan' ? 'nat' : ''));
                        var tb = ambil('manifes'); if (ke === 0) tb.innerHTML = '';
                        tb.appendChild(bikin('tr', 'baru', '<td>' + ps.nama + '</td><td class="mono">' + esc(label) + '</td><td>' + ps.ubah + '</td>'));
                        ke++;
                        setTimeout(soalBerikut, 300);
                    });
                }, ke + 1);
                if (ke > 0) blok.scrollIntoView({ block: 'nearest', behavior: gerakDikurangi() ? 'auto' : 'smooth' });
            }
            soalBerikut();
        };
    }

    function tahapRangkum(wadah, api) {
        wadah.innerHTML = '<p>Bandingkan manifes ketiga rute tadi, lalu jawab rangkuman ini.</p><div id="soal6r"></div>';
        deretPilihan(ambil('soal6r'), [
            { s: 'Pada <b>srcnat</b> (rute A dan C), bagian label yang diubah router saat paket <b>pergi</b> adalah…', o: ['Alamat asal (dan port asal bila bentrok)', 'Alamat dan port tujuan', 'Asal dan tujuan sekaligus', 'Tidak ada yang diubah'], b: 0,
                j: 'srcnat = source NAT, yang diubah bagian asal (source).', h: 'Lihat kolom "Yang berubah" di pos WAN saat pergi.' },
            { s: 'Pada <b>dstnat</b> (rute B), bagian label yang diubah router saat paket <b>pergi</b> adalah…', o: ['Alamat asal', 'Alamat dan port tujuan', 'Hanya protokol', 'Alamat MAC'], b: 1,
                j: 'dstnat = destination NAT: tujuan 10.10.10.11:8080 menjadi 192.168.10.100:80.', h: 'Lihat rute B di pos LAN saat pergi.' },
            { s: 'Pada paket <b>balasan</b>, siapa yang mengembalikan terjemahan alamat?', o: ['Perlu aturan NAT kedua yang ditulis manual', 'Server tujuan', 'Router secara otomatis berdasarkan connection tracking', 'R-ISP'], b: 2,
                j: 'Cukup satu aturan. Connection tracking mencatat terjemahannya, lalu router membaliknya sendiri untuk balasan.', h: 'Ingat buku tamu router.' }
        ], api, api.selesai);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bukaLoket({
            id: 'loket6', batas: [2, 6], target: 480,
            cerita: 'Bagian pelacakan Ekspedisi NAT memeriksa label setiap amplop di dua pos: <b>Pos LAN</b> (antara LAN dan router) dan <b>Pos WAN</b> (antara router dan jaringan luar). Tebak label amplop di setiap pos, saat pergi maupun pulang.',
            tujuan: ['Menelusuri perubahan alamat dan port paket pada srcnat (masquerade dan src-nat).', 'Menelusuri perubahan alamat paket pada dstnat (port forwarding).', 'Menjelaskan peran connection tracking pada paket balasan.'],
            tahap: RUTE.map(function (r) {
                return { judul: r.judul, petunjuk: 'Pilih label amplop yang benar di setiap pos. Amplop berjalan setelah jawabanmu benar.', buat: buatRute(r),
                    bantuan: '<ul><li>Di <b>Pos LAN saat pergi</b> dan <b>Pos WAN saat pergi</b>: bedanya hanya yang diterjemahkan router.</li><li>Pada balasan, <b>asal dan tujuan bertukar</b>.</li><li>srcnat mengubah <b>asal</b>, dstnat mengubah <b>tujuan</b>. Balasan dibalik otomatis oleh router.</li></ul>' };
            }).concat([{ judul: 'Rangkuman pelacakan', petunjuk: 'Tiga soal rangkuman.', buat: tahapRangkum,
                bantuan: '<p>srcnat → <b>asal</b>; dstnat → <b>tujuan</b>; balasan dibalik oleh <b>connection tracking</b>.</p>' }])
        });
    });
})();
