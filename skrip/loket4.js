(function () {
    var esc = amankan;

    var SURAT = [
        { arah: 'out', dari: '192.168.10.11:51000', ke: '8.8.8.8:53', proto: 'udp', node: 'pc11',
            o: ['10.10.10.11:51000', '192.168.10.1:51000', '10.10.10.1:51000', '8.8.8.8:51000'], b: 0,
            j: 'Masquerade mengganti alamat asal dengan IP ether1 (10.10.10.11). Port asal 51000 belum dipakai, jadi tetap.',
            h: 'Alamat pengirim diganti alamat WAN router, bukan alamat LAN, bukan alamat R-ISP.',
            catat: ['192.168.10.11:51000', '8.8.8.8:53', 'asal jadi 10.10.10.11:51000'] },
        { arah: 'out', dari: '192.168.10.12:51544', ke: '103.10.20.1:443', proto: 'tcp', node: 'pc12',
            o: ['10.10.10.11:51544', '10.10.10.11:443', '192.168.10.12:51544', '103.10.20.1:51544'], b: 0,
            j: 'Alamat asal menjadi 10.10.10.11, port asal 51544 tetap karena tidak bentrok.',
            h: 'Yang diganti hanya alamat pengirim. Port tujuan 443 milik server, bukan port asal.',
            catat: ['192.168.10.12:51544', '103.10.20.1:443', 'asal jadi 10.10.10.11:51544'] },
        { arah: 'in', dari: '8.8.8.8:53', ke: '10.10.10.11:51000', proto: 'udp', tuju: 'pc11',
            j: 'Cocok dengan buku tamu baris 1, jadi tujuan dikembalikan ke 192.168.10.11:51000.', h: 'Cari baris yang "asal jadi"-nya 10.10.10.11:51000.' },
        { arah: 'out', dari: '192.168.10.13:51000', ke: '8.8.8.8:53', proto: 'udp', node: 'pc13',
            o: ['10.10.10.11:51000', '10.10.10.11:62001', '192.168.10.13:62001', '10.10.10.13:51000'], b: 1,
            j: '10.10.10.11:51000 ke 8.8.8.8:53 sudah dipakai PC .11. Agar balasannya tidak tertukar, router memakai port lain, misalnya 62001.',
            h: 'Lihat buku tamu baris 1: alamat, port asal, dan tujuannya sama persis dengan surat ini. Kalau dipakai lagi, balasannya bentrok.',
            catat: ['192.168.10.13:51000', '8.8.8.8:53', 'asal jadi 10.10.10.11:62001'] },
        { arah: 'in', dari: '103.10.20.1:443', ke: '10.10.10.11:51544', proto: 'tcp', tuju: 'pc12',
            j: 'Cocok dengan baris 2, jadi diantar ke PC 192.168.10.12.', h: 'Port tujuan balasan 51544. Baris mana yang memakai port itu?' },
        { arah: 'in', dari: '10.10.10.200:50123', ke: '10.10.10.11:8080', proto: 'tcp', tuju: 'srv',
            j: 'Ini koneksi baru dari luar. Aturan dstnat "8080 → 192.168.10.100:80" cocok, jadi surat diteruskan ke web server dan dicatat di buku tamu.',
            h: 'Belum ada di buku tamu, tetapi lihat kartu aturan dstnat di samping.',
            catat: ['10.10.10.200:50123', '10.10.10.11:8080', 'tujuan jadi 192.168.10.100:80'] },
        { arah: 'in', dari: '45.60.1.9:443', ke: '10.10.10.11:40000', proto: 'tcp', tuju: 'tolak',
            j: 'Port 40000 tidak ada di buku tamu dan tidak ada aturan dstnat untuknya, jadi surat tidak diteruskan ke LAN.', h: 'Apakah ada baris buku tamu atau aturan dstnat untuk port 40000?' },
        { arah: 'in', dari: '8.8.8.8:53', ke: '10.10.10.11:62001', proto: 'udp', tuju: 'pc13',
            j: 'Port 62001 adalah port pengganti untuk PC .13 (baris 3), jadi diantar ke 192.168.10.13:51000.', h: 'Ingat surat PC .13 yang tadi diberi port baru.' },
        { arah: 'out', dari: '192.168.10.100:80', ke: '10.10.10.200:50123', proto: 'tcp', node: 'srv',
            o: ['10.10.10.11:8080', '10.10.10.11:80', '192.168.10.100:80', '10.10.10.200:8080'], b: 0,
            j: 'Ini balasan web server untuk koneksi baris 4. Router membalik dst-nat: alamat asal dikembalikan menjadi 10.10.10.11:8080, persis alamat yang dibuka laptop penguji.',
            h: 'Laptop penguji tadi membuka 10.10.10.11:8080. Balasan harus tampak datang dari alamat itu juga.' },
        { arah: 'in', dari: '10.10.10.77:51515', ke: '10.10.10.11:3389', proto: 'tcp', tuju: 'tolak',
            j: 'Tidak ada aturan dstnat untuk port 3389 (Remote Desktop) dan bukan balasan koneksi mana pun, jadi tidak diteruskan ke LAN. Bagus, pintu yang tidak dibuka tetap tertutup.', h: 'Hanya port 8080 yang punya aturan dstnat.' }
    ];
    var KOTAK = [
        { id: 'pc11', t: 'PC 192.168.10.11' }, { id: 'pc12', t: 'PC 192.168.10.12' }, { id: 'pc13', t: 'PC 192.168.10.13' },
        { id: 'srv', t: 'Server 192.168.10.100' }, { id: 'tolak', t: 'Tidak diteruskan', k: 'tidak ada di buku tamu / aturan' }
    ];

    function tahapLoket(wadah, api) {
        wadah.innerHTML =
            '<div class="antrean" id="antrean" aria-label="Antrean surat"></div>' +
            '<div class="diorama" id="pg4"></div>' +
            '<div class="loket-meja">' +
            '<div><h3>' + ikonCap('amplop', 'ikon') + ' Surat di loket <span id="no-surat"></span></h3><div id="meja"></div><div class="tanggapan" id="ub4" aria-live="polite"></div></div>' +
            '<div><h3>' + ikonCap('buku', 'ikon') + ' Buku tamu router</h3><div class="tabel-gulir"><table class="tabel-resi" id="bt"><thead><tr><th>#</th><th>Asal</th><th>Tujuan</th><th>Catatan NAT</th></tr></thead><tbody><tr class="kosong"><td colspan="4">masih kosong</td></tr></tbody></table></div>' +
            '<div class="catatan" style="margin-top:10px"><b>Aturan di router</b><br><span class="mono">srcnat out-interface=ether1 action=masquerade</span><br><span class="mono">dstnat in-interface=ether1 tcp dst-port=8080 → 192.168.10.100:80</span><br>IP WAN (ether1): <b class="mono">10.10.10.11</b></div></div>' +
            '</div>';
        var ant = ambil('antrean');
        SURAT.forEach(function () { ant.appendChild(bikin('span')); });
        var pg = bikinDiorama(ambil('pg4'), {
            lebar: 760, tinggi: 290, alt: 'Tiga PC dan server di LAN, router loket NAT, dan internet',
            simpul: [
                { id: 'pc11', x: 70, y: 60, jenis: 'pc', label: 'PC .11' }, { id: 'pc12', x: 215, y: 60, jenis: 'pc', label: 'PC .12' },
                { id: 'pc13', x: 70, y: 200, jenis: 'pc', label: 'PC .13' }, { id: 'srv', x: 215, y: 200, jenis: 'server', label: 'Server .100' },
                { id: 'rk', x: 430, y: 130, jenis: 'router', label: 'Loket NAT', sub: '10.10.10.11' },
                { id: 'net', x: 670, y: 130, jenis: 'awan', label: 'Internet' }
            ],
            kabel: [['pc11', 'rk'], ['pc12', 'rk'], ['pc13', 'rk'], ['srv', 'rk'], ['rk', 'net', 'ether1 (WAN)']],
            hp: { lebar: 380, tinggi: 470, pos: { pc11: [65, 60], pc12: [190, 60], pc13: [315, 60], srv: [70, 235], rk: [260, 235], net: [260, 400] } },
            klik: function (id) {
                var t = { rk: 'Petugas loket: mengganti alamat surat keluar dan mencocokkan surat masuk dengan buku tamu.', net: 'Internet: hanya mengenal alamat WAN 10.10.10.11.', srv: 'Web server 192.168.10.100 port 80.', paket: 'Surat yang sedang diproses.' }[id] || ('Kotak surat ' + id.replace('pc', 'PC 192.168.10.'));
                kasihTanggapan(ambil('ub4'), 'info', t);
            }
        });
        var ke = 0, baris = 0, sibuk = false;

        function catat(c) {
            var tb = ambil('bt').querySelector('tbody'), kosong = tb.querySelector('.kosong');
            if (kosong) kosong.remove();
            baris++;
            var tr = bikin('tr', 'baru', '<td>' + baris + '</td><td class="mono">' + c[0] + '</td><td class="mono">' + c[1] + '</td><td class="mono">' + c[2] + '</td>');
            tr.dataset.port = c[2].split(':').pop();
            tb.appendChild(tr);
        }
        // tandai baris buku tamu milik surat s: balasan dicocokkan lewat kolom Catatan NAT, koneksi dstnat lewat kolom Asal
        function sorotBaris(s) {
            ambil('bt').querySelectorAll('tbody tr').forEach(function (tr) {
                var cocok = false;
                if (s && tr.cells.length > 1) {
                    var asal = tr.cells[1].textContent, cat = tr.cells[3].textContent;
                    cocok = (s.ke && cat.indexOf(s.ke) >= 0) || asal === s.dari || asal === s.ke;
                }
                tr.classList.toggle('sorot', cocok);
            });
        }
        function htmlSurat(s, cap) {
            return '<span class="arah' + (s.arah === 'in' ? ' masuk' : '') + '">' + (s.arah === 'in' ? 'MASUK dari internet' : 'KELUAR dari LAN') + ' · ' + s.proto + '</span>' +
                '<div class="baris-surat"><b>Dari:</b><span>' + s.dari + '</span></div><div class="baris-surat"><b>Ke:</b><span>' + s.ke + '</span></div>' +
                (cap ? '<span class="cap-surat">' + cap + '</span>' : '');
        }
        function segarAntrean() {
            ant.querySelectorAll('span').forEach(function (x, i) { x.className = i < ke ? 'selesai' : i === ke ? 'kini' : ''; });
            ambil('no-surat').textContent = ke < SURAT.length ? (ke + 1) + ' dari ' + SURAT.length : '';
        }

        function tampil() {
            segarAntrean();
            var meja = ambil('meja'), s = SURAT[ke];
            ambil('ub4').innerHTML = '';
            if (!s) { meja.innerHTML = '<p class="catatan">Semua surat sudah diproses. Loket tutup!</p>'; sorotBaris(null); api.selesai(); return; }
            pg.bersih();
            if (s.arah === 'out') {
                pg.paketDi(s.node, 'dari ' + s.dari.split(':')[0]); pg.tandai(s.node, 'aktif');
                meja.innerHTML = '<div class="surat masuk-anim" id="surat-kini">' + htmlSurat(s) + '</div><p><b>Cap alamat pengirim baru</b> sebelum surat keluar lewat ether1:</p><div class="cap-pilihan" id="cap-pilihan"></div>';
                var grup = ambil('cap-pilihan');
                kocok([0, 1, 2, 3]).forEach(function (i) {
                    var b = bikin('button', 'opsi', '<span>Dari: ' + s.o[i] + '</span>'); b.type = 'button';
                    b.addEventListener('click', function () { pilihCap(s, i, b); });
                    grup.appendChild(b);
                });
                bacakan('Surat keluar dari ' + s.dari + ' ke ' + s.ke + '. Pilih cap alamat pengirim baru.');
            } else {
                pg.paketDi('net', 'ke ' + s.ke); pg.tandai('net', 'aktif');
                meja.innerHTML = '<div id="area-antar"><div class="rak gudang" data-rak="gudang"><div class="rak-isi"><button type="button" class="paket-seret surat masuk-anim" id="surat-kini" aria-pressed="false" style="display:block;width:100%;text-align:left">' + htmlSurat(s) + '</button></div></div>' +
                    '<p><b>Seret surat</b> ke rak tujuan (atau ketuk surat, lalu ketuk raknya):</p><div class="deret-rak">' +
                    KOTAK.map(function (k) { return '<div class="rak rak-surat' + (k.id === 'tolak' ? ' merah' : '') + '" data-rak="' + k.id + '"><div class="rak-kepala"><button type="button" class="rak-tombol">' + k.t + (k.k ? ' <small>' + k.k + '</small>' : '') + '</button></div><div class="rak-isi"></div></div>'; }).join('') +
                    '</div></div>';
                pasangSeret(ambil('area-antar'), { item: '.paket-seret', target: '.rak', taruh: function (kartu, rak) { antar(s, rak); } });
                bacakan('Surat masuk dari ' + s.dari + ' ke ' + s.ke + '. Antar ke rak yang tepat.');
            }
        }

        function pilihCap(s, i, b) {
            if (sibuk) return;
            if (i !== s.b) {
                b.classList.add('salah'); b.disabled = true; api.salah(); bunyikan('salah');
                kasihTanggapan(ambil('ub4'), 'salah', '<strong>Cap salah.</strong> ' + s.h);
                var sk = ambil('surat-kini'); sk.classList.remove('goyang'); void sk.offsetWidth; sk.classList.add('goyang');
                return;
            }
            sibuk = true;
            b.classList.add('benar');
            ambil('cap-pilihan').querySelectorAll('button').forEach(function (x) { x.disabled = true; });
            ambil('surat-kini').innerHTML = htmlSurat({ arah: s.arah, proto: s.proto, dari: s.o[s.b], ke: s.ke }, 'NAT<br>' + s.o[s.b].split(':')[1]);
            bunyikan('cap');
            kasihTanggapan(ambil('ub4'), 'benar', '<strong>Tepat!</strong> ' + s.j);
            if (s.catat) catat(s.catat); else sorotBaris({ ke: '', dari: s.ke });
            pg.kirim('rk', 600).then(function () { return pg.cap('rk', 'NAT'); })
                .then(function () { pg.label('dari ' + s.o[s.b], 'nat'); return pg.kirim('net', 700); })
                .then(function () { return tunggu(700); })
                .then(function () { sibuk = false; ke++; tampil(); });
        }

        function antar(s, rak) {
            if (sibuk) return;
            var id = rak.dataset.rak;
            if (id === 'gudang') return;
            var kartu = ambil('surat-kini');
            if (id !== s.tuju) {
                api.salah(); bunyikan('salah');
                kasihTanggapan(ambil('ub4'), 'salah', '<strong>Salah rak.</strong> ' + s.h);
                kartu.classList.remove('goyang'); void kartu.offsetWidth; kartu.classList.add('goyang');
                return;
            }
            sibuk = true;
            kartu.classList.remove('masuk-anim');   // biar nggak animasi ulang pas pindah rak
            rak.querySelector('.rak-isi').appendChild(kartu);
            kartu.disabled = true; kartu.classList.add('benar');
            bunyikan('benar');
            kasihTanggapan(ambil('ub4'), 'benar', '<strong>Tepat!</strong> ' + s.j);
            if (s.catat) catat(s.catat);
            sorotBaris(s);
            var p = pg.kirim('rk', 700);
            if (s.tuju === 'tolak') p = p.then(function () { pg.label('tidak diteruskan', 'gagal'); pg.silang('rk'); return tunggu(900); });
            else p = p.then(function () { return pg.cap('rk', 'CEK'); })
                .then(function () { pg.label('ke ' + (s.tuju === 'srv' ? '192.168.10.100:80' : '192.168.10.' + s.tuju.replace('pc', '')), 'balas'); return pg.kirim(s.tuju, 700); })
                .then(function () { pg.tandai(s.tuju, 'sampai'); return tunggu(700); });
            p.then(function () { sibuk = false; ke++; tampil(); });
        }

        tampil();
    }

    function tahapRenungan(wadah, api) {
        wadah.innerHTML = '<p>Loket sudah tutup. Jawab tiga pertanyaan petugas senior tentang kerja hari ini.</p><div id="soal4"></div>';
        deretPilihan(ambil('soal4'), [
            { s: 'Kapan router mengganti <b>port asal</b> saat menerjemahkan surat keluar?', o: ['Setiap kali, untuk semua surat', 'Saat alamat WAN, port asal, dan tujuan yang sama sudah dipakai koneksi lain', 'Hanya untuk surat ke port 443', 'Tidak pernah, port selalu tetap'], b: 1,
                j: 'Port diganti hanya bila kombinasinya bentrok, seperti PC .11 dan PC .13 yang sama-sama memakai 51000 ke 8.8.8.8:53.', h: 'Ingat surat PC .13 yang diberi port 62001.' },
            { s: 'Surat dari internet ke port yang <b>tidak ada</b> di buku tamu dan tidak punya aturan dstnat akan…', o: ['Diteruskan ke semua PC', 'Diantar ke server .100', 'Tidak diteruskan ke LAN', 'Dikembalikan ke R-ISP dengan alamat baru'], b: 2,
                j: 'Router tidak tahu pemiliknya, jadi tidak diteruskan ke LAN. Inilah sebab NAT secara tidak langsung menyembunyikan LAN (tetapi NAT tetap bukan pengganti firewall).', h: 'Ingat surat ke port 40000 dan 3389.' },
            { s: 'WAN sekolah mendapat IP dari DHCP ISP sehingga alamatnya bisa berubah. Action srcnat yang tepat untuk loket ini adalah…', o: ['masquerade', 'src-nat dengan to-addresses tetap', 'dst-nat', 'redirect'], b: 0,
                j: 'Masquerade selalu membaca IP interface keluar, jadi tetap benar walaupun alamat WAN berganti. src-nat cocok untuk WAN statis.', h: 'Action mana yang membaca alamat interface secara otomatis?' }
        ], api, api.selesai);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bukaLoket({
            id: 'loket4', batas: [1, 4], target: 420,
            cerita: 'Hari ini kamu bertugas di <b>loket NAT</b>. Surat dari PC di LAN harus diberi cap alamat kantor (alamat WAN) sebelum keluar. Surat balasan dari internet harus diantar ke meja yang benar dengan melihat <b>buku tamu</b>. Surat tak dikenal? Jangan diteruskan!',
            tujuan: ['Menerjemahkan alamat asal paket keluar (srcnat masquerade), termasuk saat port bentrok.', 'Mengembalikan paket balasan ke PC yang tepat memakai connection tracking.', 'Membedakan paket yang diteruskan karena aturan dstnat dan paket yang ditolak.'],
            tahap: [
                { judul: 'Layani 10 surat di loket', petunjuk: 'Surat keluar: pilih cap. Surat masuk: seret ke rak tujuan. Buku tamu terisi otomatis.', buat: tahapLoket,
                    bantuan: '<ul><li><b>Surat keluar</b>: alamat pengirim diganti <code>10.10.10.11</code>, port asal tetap kecuali sudah dipakai untuk tujuan yang sama (bentrok), maka diganti port lain.</li><li><b>Surat masuk</b>: cari port tujuannya di kolom Catatan NAT buku tamu. Bila tidak ada, lihat aturan dstnat (hanya port 8080). Bila tetap tidak ada, pilih <b>Tidak diteruskan</b>.</li><li>Balasan dari server .100 harus tampak datang dari <code>10.10.10.11:8080</code>.</li></ul>' },
                { judul: 'Evaluasi petugas loket', petunjuk: 'Tiga soal pilihan ganda tentang kerja loket tadi.', buat: tahapRenungan,
                    bantuan: '<p>Port asal diganti hanya bila <b>bentrok</b>. Surat tak dikenal <b>tidak diteruskan</b>. WAN dinamis memakai <b>masquerade</b>.</p>' }
            ]
        });
    });
})();
