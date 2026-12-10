(function () {
    var esc = amankan;

    var TOPO = {
        lebar: 760, tinggi: 250, alt: 'Laptop penguji di jaringan ISP, router kelompok, switch LAN, web server, dan PC klien',
        simpul: [
            { id: 'uji', x: 70, y: 120, jenis: 'laptop', label: 'Laptop Penguji', sub: '10.10.10.200' },
            { id: 'rk', x: 275, y: 120, jenis: 'router', label: 'R-Kelompok', sub: 'WAN 10.10.10.11' },
            { id: 'sw', x: 470, y: 120, jenis: 'switch', label: 'SW LAN', sub: '' },
            { id: 'srv', x: 680, y: 58, jenis: 'server', label: 'Web Server', sub: '192.168.10.100:80' },
            { id: 'pc', x: 680, y: 188, jenis: 'pc', label: 'PC Klien', sub: '192.168.10.11' }
        ],
        kabel: [['uji', 'rk', 'ether1'], ['rk', 'sw', 'ether2'], ['sw', 'srv'], ['sw', 'pc']],
        hp: { lebar: 390, tinggi: 420, pos: { uji: [90, 60], rk: [300, 60], sw: [300, 215], srv: [90, 215], pc: [300, 360] } }
    };

    function browser(el, ok, teks) {
        el.hidden = false;
        el.innerHTML = '<div class="jendela"><div class="jendela-judul"><span class="mono">http://10.10.10.11:8080</span><span aria-hidden="true">▢ ✕</span></div><div class="jendela-isi" style="background:#fff">' +
            (ok ? '<b>Web Server Kelompok 1</b><br>Halo dari 192.168.10.100! Halaman ini dibuka dari jaringan ISP.' : '<b style="color:var(--merah)">This site can’t be reached</b><br>' + teks) + '</div></div>';
    }

    // animasi bersama untuk tahap 1 dan 2
    function putar(pg, jenis) {
        pg.bersih();
        var kiri = jenis === 'lan' ? 'pc' : 'uji';
        pg.tandai(kiri, 'aktif');
        pg.paketDi(kiri, 'ke 10.10.10.11:8080');
        var p;
        if (jenis === 'lan') {
            p = pg.kirim('sw', 600).then(function () { return pg.kirim('rk', 600); })
                .then(function () { pg.label('masuk ether2: tak cocok', 'gagal'); pg.silang('rk'); return tunggu(700); })
                .then(function () { return 'Paket dari PC masuk lewat ether2, sedangkan aturan dstnat hanya untuk in-interface ether1. Perlu hairpin NAT.'; });
            return p;
        }
        p = pg.kirim('rk', 700);
        if (jenis === 'tidakcocok') return p.then(function () { pg.label('tak ada aturan cocok', 'gagal'); pg.silang('rk'); return tunggu(700); })
            .then(function () { return 'Tidak ada aturan dstnat yang cocok, jadi router tidak meneruskan permintaan ke LAN.'; });
        p = p.then(function () { return pg.cap('rk', 'DST'); });
        if (jenis === 'alamatsalah') return p.then(function () { pg.label('ke 192.168.10.10:80', 'nat'); return pg.kirim('sw', 700); })
            .then(function () { pg.label('host .10 tidak ada', 'gagal'); pg.silang('sw'); return tunggu(700); })
            .then(function () { return 'Router meneruskan ke 192.168.10.10, padahal server ada di .100. Hasilnya timeout.'; });
        if (jenis === 'portsalah') return p.then(function () { pg.label('ke 192.168.10.100:8080', 'nat'); return pg.kirim('sw', 700); })
            .then(function () { return pg.kirim('srv', 600); })
            .then(function () { pg.label('port tertutup', 'gagal'); pg.silang('srv'); return tunggu(700); })
            .then(function () { return 'Permintaan sampai ke server, tetapi server tidak melayani port itu. Web server mendengarkan di port 80.'; });
        p = p.then(function () { pg.label('ke 192.168.10.100:80', 'nat'); return pg.kirim('sw', 700); }).then(function () { return pg.kirim('srv', 600); });
        if (jenis === 'firewall') return p.then(function () { pg.label('diblokir Windows', 'gagal'); pg.silang('srv'); return tunggu(700); })
            .then(function () { return 'Permintaan sampai ke server, tetapi firewall Windows memblokir port 80. Counter aturan dstnat tetap bertambah.'; });
        return p.then(function () { pg.tandai('srv', 'sampai'); pg.label('halaman web', 'balas'); return tunggu(400); })
            .then(function () { return pg.kirim('sw', 600); }).then(function () { return pg.kirim('rk', 600); })
            .then(function () { pg.label('dari 10.10.10.11:8080', 'balas'); return tunggu(400); })
            .then(function () { return pg.kirim('uji', 700); })
            .then(function () { pg.tandai('uji', 'sampai'); return 'Berhasil. Router mengubah tujuan menjadi 192.168.10.100:80, lalu membalas atas nama 10.10.10.11:8080.'; });
    }

    // Tahap 1: aturan dstnat
    function tahapAturan(wadah, api) {
        function sel(id, opsi) { return '<select class="masukan" id="' + id + '"><option value="">—</option>' + opsi.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>'; }
        function inp(id, ph) { return '<input class="masukan" id="' + id + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="' + (ph || '') + '">'; }
        wadah.innerHTML = '<p>Permintaan dari luar ke <code>http://10.10.10.11:8080</code> harus sampai ke web server <code>192.168.10.100</code> port <code>80</code>. Isi aturan NAT baru, lalu tekan <b>Apply</b>.</p>' +
            '<div class="jendela" style="max-width:560px"><div class="jendela-judul"><span>IP › Firewall › NAT › New NAT Rule</span><span aria-hidden="true">▢ ✕</span></div><div class="jendela-isi"><div class="form-wb">' +
            '<label for="f-chain">Chain</label>' + sel('f-chain', [['srcnat', 'srcnat'], ['dstnat', 'dstnat']]) +
            '<label for="f-in">In. Interface</label>' + sel('f-in', [['ether1', 'ether1 (WAN)'], ['ether2', 'ether2 (LAN)']]) +
            '<label for="f-proto">Protocol</label>' + sel('f-proto', [['tcp', '6 (tcp)'], ['udp', '17 (udp)'], ['icmp', '1 (icmp)']]) +
            '<label for="f-port">Dst. Port</label>' + inp('f-port', 'angka') +
            '<label for="f-aksi">Action</label>' + sel('f-aksi', [['accept', 'accept'], ['masquerade', 'masquerade'], ['src-nat', 'src-nat'], ['dst-nat', 'dst-nat'], ['redirect', 'redirect']]) +
            '<label for="f-ke">To Addresses</label>' + inp('f-ke', 'alamat IP') +
            '<label for="f-keport">To Ports</label>' + inp('f-keport', 'angka') +
            '</div><div class="deret-tombol"><button type="button" class="tombol tombol-tinta" id="f-apply">Apply</button></div></div></div>' +
            '<ul class="daftar-tanggapan" id="f-cek" aria-live="polite"></ul><div class="diorama" id="pg2a"></div><p class="kartu-paket" id="f-info" aria-live="polite">Laptop penguji menunggu aturanmu.</p><div id="f-browser" hidden></div>';
        var pg = bikinDiorama(ambil('pg2a'), Object.assign({}, TOPO, { klik: function (id) {
            var t = { uji: 'Laptop penguji guru di jaringan ISP (10.10.10.200). Ia hanya tahu alamat WAN router.', rk: 'R-Kelompok: aturan dstnat dibaca dari atas ke bawah untuk paket yang masuk.', sw: 'Switch LAN meneruskan paket ke perangkat di 192.168.10.0/24.', srv: 'Web server Python (python -m http.server 80) di 192.168.10.100.', pc: 'PC klien di LAN.', paket: 'Amplop permintaan HTTP.' }[id];
            if (t) ambil('f-info').textContent = t;
        } }));
        var jalan = false;
        ambil('f-apply').addEventListener('click', function () {
            if (jalan) return;
            var v = {}; ['f-chain', 'f-in', 'f-proto', 'f-port', 'f-aksi', 'f-ke', 'f-keport'].forEach(function (k) { v[k] = ambil(k).value.trim(); });
            var c = [];
            if (v['f-chain'] !== 'dstnat') c.push('Chain: paket dari luar diubah <b>tujuannya</b>, jadi pakai chain dstnat.');
            if (v['f-in'] !== 'ether1') c.push('In. Interface: tamu dari jaringan ISP masuk lewat ether1 (WAN).');
            if (v['f-proto'] !== 'tcp') c.push('Protocol: web (HTTP) memakai tcp. Dst. Port hanya bisa diisi bila protocol tcp atau udp.');
            if (v['f-port'] !== '8080') c.push('Dst. Port: tamu membuka alamat WAN di port 8080.');
            if (v['f-aksi'] !== 'dst-nat') c.push('Action: untuk meneruskan ke server di LAN, pilih dst-nat.');
            if (v['f-ke'] !== '192.168.10.100') c.push('To Addresses: isi dengan alamat web server di LAN.');
            if (v['f-keport'] !== '80') c.push('To Ports: web server mendengarkan di port 80.');
            ['f-chain', 'f-in', 'f-proto', 'f-port', 'f-aksi', 'f-ke', 'f-keport'].forEach(function (k) { ambil(k).classList.remove('salah', 'benar'); });
            if (c.length) {
                api.salah(); bunyikan('salah');
                daftarTanggapan(ambil('f-cek'), c.map(function (t) { return ['err', t]; }));
                var awal = { 'Chain': 'f-chain', 'In. Interface': 'f-in', 'Protocol': 'f-proto', 'Dst. Port': 'f-port', 'Action': 'f-aksi', 'To Addresses': 'f-ke', 'To Ports': 'f-keport' };
                c.forEach(function (t) { var k = awal[t.split(':')[0]]; if (k) ambil(k).classList.add('salah'); });
                // tunjukkan juga akibatnya di animasi
                jalan = true;
                var jenis = (v['f-chain'] !== 'dstnat' || v['f-in'] !== 'ether1' || v['f-proto'] !== 'tcp' || v['f-port'] !== '8080' || v['f-aksi'] !== 'dst-nat') ? 'tidakcocok' : v['f-ke'] !== '192.168.10.100' ? 'alamatsalah' : 'portsalah';
                putar(pg, jenis).then(function (t) { ambil('f-info').textContent = 'Gagal. ' + t; browser(ambil('f-browser'), false, 'ERR_CONNECTION_TIMED_OUT'); jalan = false; });
                return;
            }
            ['f-chain', 'f-in', 'f-proto', 'f-port', 'f-aksi', 'f-ke', 'f-keport'].forEach(function (k) { ambil(k).classList.add('benar'); ambil(k).disabled = true; });
            ambil('f-apply').disabled = true; jalan = true;
            daftarTanggapan(ambil('f-cek'), [['ok', 'Aturan tersimpan: <span class="mono">chain=dstnat in-interface=ether1 protocol=tcp dst-port=8080 action=dst-nat to-addresses=192.168.10.100 to-ports=80</span>']]);
            bunyikan('benar');
            ambil('f-info').textContent = 'Laptop penguji membuka http://10.10.10.11:8080 …';
            putar(pg, 'berhasil').then(function (t) { ambil('f-info').textContent = t; browser(ambil('f-browser'), true); jalan = false; api.selesai(); });
        });
    }

    // Tahap 2: skenario uji akses
    function tahapSkenario(wadah, api) {
        wadah.innerHTML = '<p>Tebak hasil setiap skenario. Mau memastikan? Tekan <b>Putar animasi</b> pada skenario itu. Aturan awal: <span class="mono">dstnat in-interface=ether1 tcp dst-port=8080 → 192.168.10.100:80</span>.</p>' +
            '<div class="diorama" id="pg2b"></div><p class="kartu-paket" id="skn-info" aria-live="polite">Pilih skenario untuk diputar.</p><div id="skn-soal"></div>';
        var pg = bikinDiorama(ambil('pg2b'), TOPO), jalan = false;
        var HSL = ['Berhasil, halaman web tampil', 'Gagal: belum ada hairpin NAT', 'Gagal: to-addresses salah', 'Gagal: diblokir firewall Windows server', 'Gagal: in-interface aturan salah'];
        var SKN = { 1: 'lan', 2: 'berhasil', 3: 'firewall', 4: 'alamatsalah', 5: 'tidakcocok' };
        wadah.addEventListener('click', function (e) {
            var b = e.target.closest('[data-skn]'); if (!b || jalan) return;
            jalan = true; ambil('skn-info').textContent = 'Memutar skenario ' + b.dataset.skn + ' …';
            ambil('pg2b').scrollIntoView({ block: 'nearest', behavior: gerakDikurangi() ? 'auto' : 'smooth' });
            putar(pg, SKN[b.dataset.skn]).then(function (t) { ambil('skn-info').textContent = 'Skenario ' + b.dataset.skn + ': ' + t; jalan = false; });
        });
        function tb(n) { return ' <button type="button" class="tombol tombol-mini tombol-garis" data-skn="' + n + '">' + ikonCap('lanjut') + ' Putar animasi</button>'; }
        deretPilihan(ambil('skn-soal'), [
            { s: '<b>Skenario 1.</b> Aturan benar. <b>PC Klien di LAN</b> membuka <code>http://10.10.10.11:8080</code>.' + tb(1), o: HSL, b: 1,
                j: 'Dari LAN, paket masuk lewat ether2 sehingga aturan (in-interface=ether1) tidak cocok. Solusinya hairpin NAT (pengayaan).', h: 'Lewat interface mana paket dari PC Klien masuk ke router?' },
            { s: '<b>Skenario 2.</b> Aturan benar dan web server menyala. <b>Laptop penguji</b> membuka <code>http://10.10.10.11:8080</code>.' + tb(2), o: HSL, b: 0,
                j: 'Router meneruskan ke 192.168.10.100:80 dan balasannya kembali lewat router.', h: 'Semua syarat terpenuhi. Apa yang terjadi?' },
            { s: '<b>Skenario 3.</b> Seperti skenario 2, tetapi firewall Windows di laptop server belum mengizinkan port 80.' + tb(3), o: HSL, b: 3,
                j: 'Router sudah benar; yang menolak adalah server. Uji server dari LAN untuk membuktikannya.', h: 'Router sudah benar. Siapa yang menolak?' },
            { s: '<b>Skenario 4.</b> Seperti skenario 2, tetapi aturan diisi <code>to-addresses=192.168.10.10</code>.' + tb(4), o: HSL, b: 2,
                j: 'Permintaan diteruskan ke alamat yang tidak ada. Samakan to-addresses dengan IP server.', h: 'Server ada di alamat berapa?' },
            { s: '<b>Skenario 5.</b> Aturan diisi <code>in-interface=ether2</code>. Laptop penguji membuka <code>http://10.10.10.11:8080</code>.' + tb(5), o: HSL, b: 4,
                j: 'Tamu dari jaringan ISP masuk lewat ether1, jadi aturan dengan in-interface=ether2 tidak pernah cocok. Counter Packets aturan tetap 0.', h: 'Laptop penguji ada di jaringan ISP. Ia masuk lewat interface mana?' }
        ], api, api.selesai);
    }

    // Tahap 3: isian singkat
    function tahapIsian(wadah, api) {
        wadah.innerHTML = '<p>Ketik jawaban singkat. Huruf besar/kecil dan spasi tidak berpengaruh.</p><div id="isi2"></div>';
        isianSingkat(ambil('isi2'), [
            { s: 'Chain NAT yang dipakai untuk port forwarding adalah …', terima: ['dstnat', 'dst-nat', 'chain dstnat', 'chain=dstnat', 'dst nat'], j: 'dstnat mengubah alamat tujuan paket yang masuk.', h: 'Yang diubah adalah alamat tujuan (destination).' },
            { s: 'Port bawaan layanan web HTTP adalah …', terima: ['80', 'port 80', 'tcp 80', 'tcp/80'], ph: 'angka', j: 'HTTP memakai port 80 (HTTPS memakai 443).', h: 'Lihat To Ports pada aturan di tahap 1.' },
            { s: 'Port HTTPS (web terenkripsi) adalah …', terima: ['443', 'port 443', 'tcp 443', 'tcp/443'], ph: 'angka', j: 'HTTPS memakai port 443.', h: 'Angkanya tiga digit, diawali 4.' },
            { s: 'Port Winbox yang tidak boleh diteruskan ke internet adalah …', terima: ['8291', 'port 8291', 'tcp 8291', 'tcp/8291'], ph: 'angka', j: '8291. Membukanya ke internet sama dengan mengundang orang asing mengatur router.', h: 'Empat digit, diawali 82.' },
            { s: 'Parameter aturan dstnat untuk membatasi alamat asal yang boleh masuk adalah …', terima: ['src-address', 'src address', 'srcaddress', 'src-address=', 'source address'], ph: 'nama parameter', j: 'src-address, misalnya src-address=10.10.10.200.', h: 'Alamat asal dalam bahasa Inggris: source address, disingkat di RouterOS.' }
        ], api, api.selesai, 'is2');
    }

    // Tahap 4: port aman
    function tahapPort(wadah, api) {
        var PORTS = [
            { id: 'p80', t: '80', k: 'HTTP web profil sekolah', b: 'boleh', j: 'layanan publik yang memang untuk dikunjungi.' },
            { id: 'p443', t: '443', k: 'HTTPS e-learning sekolah', b: 'boleh', j: 'layanan publik terenkripsi.' },
            { id: 'p8080', t: '8080', k: 'web praktik kelompok', b: 'boleh', j: 'layanan web yang memang dibuka untuk diuji.' },
            { id: 'p25565', t: '25565', k: 'server game kelas', b: 'boleh', j: 'layanan untuk pemain; tetap pantau dan batasi bila perlu.' },
            { id: 'p8291', t: '8291', k: 'Winbox router', b: 'jangan', j: 'port manajemen router; orang luar bisa mencoba masuk dan mengubah konfigurasi.' },
            { id: 'p22', t: '22', k: 'SSH router', b: 'jangan', j: 'akses terminal router, sasaran tebak password.' },
            { id: 'p23', t: '23', k: 'Telnet router', b: 'jangan', j: 'akses manajemen tanpa enkripsi.' },
            { id: 'p3389', t: '3389', k: 'Remote Desktop PC guru', b: 'jangan', j: 'akses penuh ke PC; gunakan VPN bila perlu dari luar.' },
            { id: 'p8728', t: '8728', k: 'API RouterOS', b: 'jangan', j: 'antarmuka manajemen router juga.' },
            { id: 'p3306', t: '3306', k: 'database nilai siswa', b: 'jangan', j: 'database berisi data pribadi tidak diakses langsung dari internet.' }
        ];
        wadah.innerHTML = '<p>Port forwarding membuka pintu dari internet ke dalam LAN. Pilah: mana layanan untuk pengunjung, mana pintu untuk mengatur perangkat atau data penting?</p><div id="srt2"></div>';
        pilahKartu(ambil('srt2'), {
            item: PORTS,
            bin: [{ id: 'boleh', t: 'Boleh dibuka', k: 'layanan untuk pengunjung', kelas: 'hijau' }, { id: 'jangan', t: 'Jangan dibuka ke internet', k: 'manajemen / akses penuh / data penting', kelas: 'merah' }],
            benar: function (it) { return it.b; },
            jelas: function (it) { return (it.b === 'boleh' ? 'boleh dibuka' : 'jangan dibuka') + ': ' + it.j; },
            petunjuk: 'Tanyakan: ini layanan untuk tamu, atau pintu untuk mengatur perangkat dan data?'
        }, api, api.selesai);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bukaLoket({
            id: 'loket2', batas: [2, 6], target: 480,
            cerita: 'Guru produktif ingin web server praktik di ruang server bisa dibuka dari luar lab. Tamu dari jaringan ISP hanya tahu alamat WAN router <b>10.10.10.11</b>. Port forwarding (<b>dstnat</b>) adalah petunjuk di loket: "tamu ke pintu 8080, antar ke ruang server pintu 80".',
            tujuan: ['Mengonfigurasi dstnat (port forwarding) di Winbox.', 'Menganalisis hasil uji akses dari luar dan dari LAN.', 'Menentukan port yang aman dan berbahaya untuk dibuka ke internet.'],
            tahap: [
                { judul: 'Aturan dstnat di Winbox', petunjuk: 'Isi semua kolom, tekan Apply, lalu lihat laptop penguji mencobanya.', buat: tahapAturan,
                    bantuan: '<p>Isian lengkapnya:</p><ul><li>Chain <b>dstnat</b>, In. Interface <b>ether1</b></li><li>Protocol <b>tcp</b>, Dst. Port <b>8080</b></li><li>Action <b>dst-nat</b>, To Addresses <b>192.168.10.100</b>, To Ports <b>80</b></li></ul>' },
                { judul: 'Berhasil atau gagal?', petunjuk: 'Tebak hasil kelima skenario. Animasi boleh diputar kapan saja.', buat: tahapSkenario,
                    bantuan: '<p>Urutkan pemeriksaanmu seperti amplop berjalan: (1) apakah paket <b>cocok</b> dengan aturan (in-interface, protocol, dst-port)? (2) diteruskan ke <b>alamat</b> yang benar? (3) apakah <b>server</b> mau menerima? Paket dari PC di LAN masuk lewat ether2.</p>' },
                { judul: 'Isian singkat', petunjuk: 'Jawab kelima isian, lalu tekan Periksa.', buat: tahapIsian,
                    bantuan: '<p>Kata kunci yang dipakai: <b>dstnat</b>, port <b>80</b> dan <b>443</b>, Winbox <b>8291</b>, dan parameter alamat asal <b>src-address</b>.</p>' },
                { judul: 'Pintu mana yang boleh dibuka?', petunjuk: 'Seret setiap port ke rak yang tepat, lalu Periksa.', buat: tahapPort,
                    bantuan: '<p>Port <b>manajemen</b> (Winbox 8291, SSH 22, Telnet 23, API 8728), <b>remote desktop</b> (3389), dan <b>database</b> (3306) jangan diteruskan ke internet. Layanan web dan game untuk pengunjung boleh dibuka.</p>' }
            ]
        });
    });
})();
