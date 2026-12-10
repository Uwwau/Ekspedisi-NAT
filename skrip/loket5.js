(function () {

    var TOPO = {
        lebar: 760, tinggi: 260, alt: 'Laptop rumah kepala sekolah, orang asing, router, switch, NVR CCTV, dan web server',
        simpul: [
            { id: 'rumah', x: 70, y: 62, jenis: 'laptop', label: 'Rumah Kepsek', sub: '10.10.10.200' },
            { id: 'asing', x: 70, y: 196, jenis: 'orang', label: 'Orang asing', sub: '10.10.10.77' },
            { id: 'rk', x: 285, y: 128, jenis: 'router', label: 'R-Kelompok', sub: 'WAN 10.10.10.11' },
            { id: 'sw', x: 470, y: 128, jenis: 'switch', label: 'SW LAN', sub: '' },
            { id: 'nvr', x: 680, y: 62, jenis: 'kamera', label: 'NVR CCTV', sub: '192.168.10.60:80' },
            { id: 'srv', x: 680, y: 196, jenis: 'server', label: 'Web Server', sub: '192.168.10.100:80' }
        ],
        kabel: [['rumah', 'rk'], ['asing', 'rk'], ['rk', 'sw', 'ether2'], ['sw', 'nvr'], ['sw', 'srv']],
        hp: { lebar: 390, tinggi: 420, pos: { rumah: [85, 55], asing: [300, 55], rk: [195, 200], sw: [195, 345], nvr: [60, 345], srv: [330, 345] } }
    };

    // tampilan layar CCTV (SVG): bisa diklik untuk ganti kamera
    function layarCctv(el) {
        var kam = 0;
        var ADEGAN = [
            '<rect width="320" height="180" fill="#2c3a2f"/><rect y="110" width="320" height="70" fill="#4a4f4a"/><path d="M0 120h320M40 180l30-70M140 180l10-70M240 180l-10-70" stroke="#c9c9a0" stroke-width="2"/>' +
            '<rect x="40" y="120" width="70" height="30" rx="6" fill="#7aa0c8"/><rect x="200" y="125" width="60" height="26" rx="6" fill="#c87a6e"/><circle cx="60" cy="152" r="6" fill="#111"/><circle cx="95" cy="152" r="6" fill="#111"/><circle cx="215" cy="152" r="5" fill="#111"/><circle cx="248" cy="152" r="5" fill="#111"/>' +
            '<text x="10" y="20" fill="#d5f5dc" font-size="12" font-family="Consolas, monospace">CAM-01 PARKIR</text>',
            '<rect width="320" height="180" fill="#33404f"/><rect x="0" y="40" width="320" height="140" fill="#6b5a45"/><rect x="110" y="60" width="100" height="120" fill="#a3876a" stroke="#3a2f24" stroke-width="3"/><path d="M110 60h100M160 60v120" stroke="#3a2f24" stroke-width="3"/>' +
            '<rect x="20" y="70" width="60" height="60" fill="#d8c9a6"/><text x="160" y="52" fill="#ffe6a8" font-size="12" text-anchor="middle" font-family="Trebuchet MS, sans-serif">SMK NEGERI 1 SAWIT</text>' +
            '<text x="10" y="20" fill="#d5f5dc" font-size="12" font-family="Consolas, monospace">CAM-02 GERBANG</text>'
        ];
        function gambar() {
            el.innerHTML = '<div class="layar-cctv"><button type="button" class="tombol tombol-mini tombol-garis" style="color:#fff;border-color:#fff;margin-bottom:6px" id="tbl-kam">Ganti kamera</button>' +
                '<svg viewBox="0 0 320 180" role="img" aria-label="Tayangan CCTV ' + (kam ? 'gerbang' : 'parkir') + '">' + ADEGAN[kam] +
                '<circle class="rec" cx="292" cy="16" r="6" fill="#e0412f"/><text x="250" y="20" fill="#ff9c8f" font-size="12" font-family="Consolas, monospace">REC</text>' +
                '<text x="10" y="172" fill="#d5f5dc" font-size="11" font-family="Consolas, monospace">http://10.10.10.11:8081 · ' + new Date().toLocaleTimeString('id-ID') + '</text></svg></div>';
            ambil('tbl-kam').addEventListener('click', function () { kam = 1 - kam; gambar(); });
        }
        el.hidden = false; gambar();
    }

    function putar(pg, dari, jenis) {
        pg.bersih();
        pg.tandai(dari, 'aktif');
        pg.paketDi(dari, 'ke 10.10.10.11:8081');
        var p = pg.kirim('rk', 700);
        if (jenis === 'tolak') return p.then(function () { pg.label('src bukan .200: tak cocok', 'gagal'); pg.silang('rk'); return tunggu(800); });
        return p.then(function () { return pg.cap('rk', 'DST'); })
            .then(function () { pg.label('ke 192.168.10.60:80', 'nat'); return pg.kirim('sw', 600); })
            .then(function () { return pg.kirim('nvr', 600); })
            .then(function () { pg.tandai('nvr', 'sampai'); pg.label('video CCTV', 'balas'); return tunggu(400); })
            .then(function () { return pg.kirim('sw', 500); }).then(function () { return pg.kirim('rk', 500); })
            .then(function () { pg.label('dari 10.10.10.11:8081', 'balas'); return pg.kirim(dari, 700); })
            .then(function () { pg.tandai(dari, 'sampai'); });
    }

    // Tahap 1
    function tahapRencana(wadah, api) {
        wadah.innerHTML = '<div class="catatan"><b>Data jaringan:</b> WAN router <code>10.10.10.11</code> (ether1). NVR CCTV di <code>192.168.10.60</code>, halaman webnya di port <code>80</code>. Port <code>8080</code> di WAN sudah dipakai untuk web server praktik (192.168.10.100).</div><div id="soal5a"></div>';
        deretPilihan(ambil('soal5a'), [
            { s: 'Pintu (port) WAN mana yang dipakai untuk CCTV?', o: ['8080', '8081', '8291', '53'], b: 1, acak: false,
                j: '8081 masih kosong. Kepala sekolah nanti membuka <code>http://10.10.10.11:8081</code>.',
                ho: { 0: '8080 sudah dipakai aturan web server. Satu port WAN hanya bisa diteruskan ke satu tujuan.', 2: '8291 adalah port Winbox router. Jangan dipakai dan jangan dibuka ke internet!', 3: '53 adalah port DNS, bukan untuk layanan web CCTV.' } },
            { s: 'Agar aturan port forwarding tidak meleset, NVR CCTV sebaiknya memakai alamat…', o: ['Dari DHCP supaya otomatis', 'Statis 192.168.10.60 dengan gateway 192.168.10.1', 'Alamat WAN router', '169.254.x.x'], b: 1,
                j: 'Alamat tetap membuat to-addresses selalu benar, dan gateway ke router membuat balasan NVR kembali lewat router.', h: 'Alamat dari DHCP bisa berubah, padahal to-addresses ditulis tetap.' },
            { s: 'Pasangan chain dan action yang tepat untuk membuka CCTV ke luar adalah…', o: ['chain=dstnat, action=dst-nat', 'chain=srcnat, action=masquerade', 'chain=dstnat, action=redirect', 'chain=srcnat, action=src-nat'], b: 0,
                j: 'Tamu dari luar diubah alamat tujuannya (dstnat) dan diteruskan ke NVR (dst-nat).', ho: { 2: 'redirect membelokkan paket ke router itu sendiri, bukan ke NVR.' }, h: 'Yang diubah adalah alamat tujuan paket yang masuk.' }
        ], api, api.selesai);
    }

    // Tahap 2
    var KOSONG = [
        { pra: '/ip firewall nat add chain=', id: 't-chain', terima: ['dstnat'], j: 'chain=dstnat', h: 'chain untuk mengubah tujuan paket masuk.' },
        { pra: ' in-interface=', id: 't-in', terima: ['ether1'], j: 'in-interface=ether1', h: 'interface tempat tamu dari luar masuk (WAN).' },
        { pra: ' protocol=', id: 't-proto', terima: ['tcp', '6'], j: 'protocol=tcp', h: 'web (HTTP) memakai protokol ini.' },
        { pra: ' dst-port=', id: 't-port', terima: ['8081'], j: 'dst-port=8081', h: 'pintu WAN yang dipilih di tahap 1.' },
        { pra: ' action=', id: 't-aksi', terima: ['dst-nat'], j: 'action=dst-nat', h: 'action untuk meneruskan ke alamat lain (pakai tanda hubung).' },
        { pra: ' to-addresses=', id: 't-ke', terima: ['192.168.10.60'], j: 'to-addresses=192.168.10.60', h: 'alamat NVR di LAN.' },
        { pra: ' to-ports=', id: 't-keport', terima: ['80'], j: 'to-ports=80', h: 'port halaman web NVR.' }
    ];
    function tahapPerintah(wadah, api) {
        wadah.innerHTML = '<p>Lengkapi perintah terminal RouterOS (New Terminal di Winbox). Isi setiap kolom, lalu tekan <b>Jalankan</b>.</p>' +
            '<div class="terminal terminal-isian" id="term5"><span class="p">[admin@R-Kelompok] &gt;</span> ' +
            KOSONG.map(function (k) { return '<span>' + k.pra + '</span><label class="sr-only" for="' + k.id + '">' + k.pra.trim() + '</label><input id="' + k.id + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">'; }).join('') +
            '<span> comment="cctv"</span></div>' +
            '<div class="deret-tombol"><button type="button" class="tombol tombol-tinta" id="tbl-jalan5">' + ikonCap('lanjut') + ' Jalankan</button></div><ul class="daftar-tanggapan" id="cek5" aria-live="polite"></ul>' +
            '<div class="diorama" id="pg5a"></div><p class="kartu-paket" id="info5a" aria-live="polite">Rumah kepala sekolah menunggu aturan port forwarding.</p><div id="cctv5"></div>';
        var pg = bikinDiorama(ambil('pg5a'), TOPO), beres = {};
        ambil('term5').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); ambil('tbl-jalan5').click(); } });
        ambil('tbl-jalan5').addEventListener('click', function () {
            var baris = [], nSalah = 0, kosong = 0;
            KOSONG.forEach(function (k) {
                var e = ambil(k.id);
                if (beres[k.id]) return;
                if (!e.value.trim()) { kosong++; return; }
                if (cekJawaban(e.value, k.terima)) { beres[k.id] = true; e.readOnly = true; e.classList.remove('salah'); e.classList.add('benar'); }
                else { nSalah++; e.classList.add('salah'); baris.push(['err', '<span class="mono">' + k.pra.trim() + '</span> belum tepat: ' + k.h]); }
            });
            if (kosong) baris.push(['inf', kosong + ' kolom masih kosong.']);
            if (nSalah) { api.salah(nSalah); bunyikan('salah'); }
            if (KOSONG.every(function (k) { return beres[k.id]; })) {
                ambil('tbl-jalan5').disabled = true;
                daftarTanggapan(ambil('cek5'), [['ok', 'Aturan masuk: <span class="mono">' + KOSONG.map(function (k) { return k.j; }).join(' ') + '</span>']]);
                bunyikan('benar');
                ambil('info5a').textContent = 'Kepala sekolah membuka http://10.10.10.11:8081 dari rumah …';
                putar(pg, 'rumah', 'ok').then(function () {
                    ambil('info5a').textContent = 'Berhasil! Router meneruskan 10.10.10.11:8081 ke 192.168.10.60:80. Klik "Ganti kamera" untuk melihat kamera lain.';
                    layarCctv(ambil('cctv5'));
                    api.selesai();
                });
            } else daftarTanggapan(ambil('cek5'), baris);
        });
    }

    // Tahap 3
    function tahapKunci(wadah, api) {
        wadah.innerHTML = '<p>Masalah! Saat diuji, <b>orang asing 10.10.10.77</b> juga bisa membuka CCTV sekolah. Tekan tombol untuk melihatnya.</p>' +
            '<div class="deret-tombol"><button type="button" class="tombol tombol-mini" id="tbl-asing">' + ikonCap('lanjut') + ' Putar: orang asing mencoba</button></div>' +
            '<div class="diorama" id="pg5b"></div><p class="kartu-paket" id="info5b" aria-live="polite">Aturan sekarang belum membatasi alamat asal.</p>' +
            '<div id="isian5" hidden><p>Tambahkan satu parameter pada aturan CCTV agar hanya laptop kepala sekolah yang boleh masuk:</p>' +
            '<div class="terminal terminal-isian"><span class="p">[admin@R-Kelompok] &gt;</span> /ip firewall nat set [find comment="cctv"] <label class="sr-only" for="k-param">nama parameter</label><input id="k-param" type="text" autocomplete="off" spellcheck="false" placeholder="parameter">=<label class="sr-only" for="k-nilai">nilai</label><input id="k-nilai" type="text" autocomplete="off" spellcheck="false" placeholder="alamat"></div>' +
            '<div class="deret-tombol"><button type="button" class="tombol tombol-tinta" id="tbl-kunci">' + ikonCap('gembok') + ' Pasang kunci</button></div><ul class="daftar-tanggapan" id="cek5b" aria-live="polite"></ul></div>' +
            '<div id="soal5c"></div>';
        var pg = bikinDiorama(ambil('pg5b'), TOPO), sudahLihat = false, terkunci = false, jalan = false;
        ambil('tbl-asing').addEventListener('click', function () {
            if (jalan) return; jalan = true;
            putar(pg, 'asing', terkunci ? 'tolak' : 'ok').then(function () {
                jalan = false;
                ambil('info5b').textContent = terkunci ? 'Ditolak. Alamat asal 10.10.10.77 tidak cocok dengan src-address, jadi aturan tidak berlaku dan paket tidak diteruskan.' : 'Gawat: orang asing ikut melihat CCTV sekolah! Aturan belum membatasi alamat asal.';
                if (!sudahLihat) { sudahLihat = true; ambil('isian5').hidden = false; bunyikan('salah'); ambil('k-param').focus(); }
            });
        });
        ambil('tbl-kunci').addEventListener('click', function () {
            if (jalan) return;
            var p = ambil('k-param'), n = ambil('k-nilai'), c = [], okP = cekJawaban(p.value, ['src-address']), okN = cekJawaban(n.value, ['10.10.10.200', '10.10.10.200/32']);
            p.classList.toggle('salah', !okP); p.classList.toggle('benar', okP); n.classList.toggle('salah', !okN); n.classList.toggle('benar', okN);
            if (!okP) c.push(['err', 'Parameter: yang dibatasi adalah alamat <b>asal</b> paket. Di RouterOS ditulis src-…']);
            if (!okN) c.push(['err', 'Nilai: isi alamat laptop kepala sekolah di jaringan ISP.']);
            if (c.length) { daftarTanggapan(ambil('cek5b'), c); api.salah(c.length); bunyikan('salah'); return; }
            terkunci = true; p.readOnly = n.readOnly = true; ambil('tbl-kunci').disabled = true; jalan = true;
            daftarTanggapan(ambil('cek5b'), [['ok', 'Kunci terpasang: <span class="mono">src-address=10.10.10.200</span>. Sekarang uji keduanya.']]);
            bunyikan('benar');
            ambil('info5b').textContent = 'Orang asing mencoba lagi …';
            putar(pg, 'asing', 'tolak').then(function () {
                ambil('info5b').textContent = 'Orang asing ditolak. Kepala sekolah mencoba …';
                return tunggu(600).then(function () { return putar(pg, 'rumah', 'ok'); });
            }).then(function () {
                jalan = false;
                ambil('info5b').textContent = 'Orang asing ditolak, kepala sekolah tetap bisa melihat CCTV. Pintu terkunci dengan benar.';
                deretPilihan(ambil('soal5c'), [
                    { s: 'Selain src-address, langkah keamanan tambahan yang paling tepat untuk NVR CCTV adalah…', o: ['Mengganti password bawaan NVR dan memperbarui firmware-nya', 'Meneruskan juga port 8291 agar mudah diatur dari rumah', 'Mematikan NAT masquerade', 'Memberi NVR alamat 10.10.10.11'], b: 0,
                        j: 'Perangkat CCTV dengan password bawaan sering dibobol. Port forwarding membuka pintu, jadi isi rumahnya juga harus dijaga.', h: 'Pilih langkah yang memperkuat NVR itu sendiri, bukan membuka pintu baru.' }
                ], api, api.selesai);
            });
        });
    }

    // Tahap 4
    function tahapKasus(wadah, api) {
        var S = ['Aturan tidak cocok (dst-port atau in-interface salah)', 'to-addresses salah atau NVR mati', 'Gateway NVR bukan router', 'Belum ada hairpin NAT', 'Alamat asal tidak diizinkan src-address'];
        var H = 'Lihat dulu counter Packets aturan: diam berarti aturan tidak cocok, bertambah berarti masalahnya setelah router.';
        wadah.innerHTML = '<p>Beberapa hari kemudian ada laporan gangguan CCTV. Tentukan penyebab yang paling mungkin.</p><div id="soal5d"></div>';
        deretPilihan(ambil('soal5d'), [
            { s: 'Kepala sekolah membuka <code>http://10.10.10.11:8081</code> dari rumah dan timeout. Counter <b>Packets</b> aturan CCTV tetap 0. Ternyata aturannya tertulis <code>dst-port=8018</code>.', o: S, b: 0, j: 'Permintaan ke 8081 tidak cocok dengan aturan 8018, jadi counter diam. Perbaiki dst-port.', h: H },
            { s: 'Counter aturan bertambah, tetapi tetap timeout. Dari router, <code>ping 192.168.10.60</code> juga RTO.', o: S, b: 1, j: 'Router sudah meneruskan, tetapi alamat tujuan tidak menjawab: to-addresses salah atau NVR mati.', h: H },
            { s: 'Counter bertambah, NVR menyala dan bisa dibuka dari PC di LAN. Dari luar tetap timeout. Pengaturan jaringan NVR: gateway <code>192.168.10.254</code>.', o: S, b: 2, j: 'Balasan NVR dikirim ke gateway yang salah sehingga tidak lewat router dan tidak diterjemahkan balik. Ubah gateway NVR ke 192.168.10.1.', h: H },
            { s: 'Dari rumah kepala sekolah berhasil, tetapi guru di lab gagal membuka <code>http://10.10.10.11:8081</code> dari PC di LAN.', o: S, b: 3, j: 'Paket dari LAN masuk lewat ether2 dan tidak cocok dengan in-interface=ether1. Perlu hairpin NAT, atau buka langsung 192.168.10.60 dari LAN.', h: 'Dari dalam LAN, paket masuk lewat interface mana?' },
            { s: 'Kepala sekolah mencoba dari HP dengan kuota seluler (alamatnya bukan 10.10.10.200) dan gagal, padahal dari laptop rumah berhasil.', o: S, b: 4, j: 'Kunci src-address hanya mengizinkan 10.10.10.200. Ini memang perilaku yang diinginkan; tambahkan alamat lain bila benar-benar perlu.', h: 'Ingat kunci yang dipasang di tahap 3.' }
        ], api, api.selesai);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bukaLoket({
            id: 'loket5', batas: [2, 5], target: 480,
            cerita: 'Kepala sekolah ingin memantau <b>CCTV parkir dan gerbang</b> dari rumah. NVR (perekam CCTV) ada di LAN sekolah. Tugasmu: buka pintu khusus di router untuk CCTV, lalu pastikan hanya kepala sekolah yang boleh lewat.',
            tujuan: ['Merancang port forwarding (dstnat) untuk layanan nyata sekolah.', 'Menulis perintah dstnat di terminal RouterOS.', 'Membatasi akses dengan src-address dan menganalisis gangguan port forwarding.'],
            tahap: [
                { judul: 'Rencana pintu CCTV', petunjuk: 'Tentukan port, alamat NVR, serta chain dan action.', buat: tahapRencana,
                    bantuan: '<p>Pilih port WAN yang <b>belum dipakai</b> dan <b>bukan port manajemen</b>: 8081. NVR memakai alamat <b>statis</b> dengan gateway router. Port forwarding: chain <b>dstnat</b>, action <b>dst-nat</b>.</p>' },
                { judul: 'Perintah dstnat di terminal', petunjuk: 'Lengkapi ketujuh kolom, lalu Jalankan.', buat: tahapPerintah,
                    bantuan: '<p class="mono">chain=dstnat in-interface=ether1 protocol=tcp dst-port=8081 action=dst-nat to-addresses=192.168.10.60 to-ports=80</p>' },
                { judul: 'Kunci pintunya', petunjuk: 'Lihat orang asing mencoba masuk, lalu pasang kunci alamat asal.', buat: tahapKunci,
                    bantuan: '<p>Parameter alamat asal di RouterOS adalah <code>src-address</code>. Nilainya alamat laptop kepala sekolah: <code>10.10.10.200</code>.</p>' },
                { judul: 'Kasus gangguan CCTV', petunjuk: 'Pecahkan kelima kasus.', buat: tahapKasus,
                    bantuan: '<ul><li>Counter 0 → aturan tidak cocok.</li><li>Counter naik, NVR tidak menjawab → to-addresses/NVR mati.</li><li>Bisa dari LAN, gagal dari luar → gateway NVR.</li><li>Gagal hanya dari LAN memakai alamat WAN → hairpin NAT.</li><li>Gagal hanya dari alamat lain → src-address.</li></ul>' }
            ]
        });
    });
})();
