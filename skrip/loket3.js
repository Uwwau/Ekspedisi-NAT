(function () {
    var esc = amankan;

    function validIP(s) {
        var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s).trim());
        return !!m && m.slice(1).every(function (o) { return Number(o) <= 255 && String(Number(o)) === o; });
    }
    function keAngka(ip) { return ip.split('.').reduce(function (a, o) { return a * 256 + Number(o); }, 0); }
    function rapi(s) { return String(s || '').replace(/\s+/g, ''); }
    function inp(id, ph, mode) { return '<input class="masukan" id="' + id + '" type="text" inputmode="' + (mode || 'decimal') + '" autocomplete="off" spellcheck="false" placeholder="' + (ph || '') + '">'; }
    function sel(id, opsi) { return '<select class="masukan" id="' + id + '"><option value="">—</option>' + opsi.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select>'; }
    function jendela(judul, isi) { return '<div class="jendela"><div class="jendela-judul"><span>' + judul + '</span><span aria-hidden="true">▢ ✕</span></div><div class="jendela-isi"><div class="form-wb">' + isi + '</div></div></div>'; }

    // tandai kolom salah/benar lalu tampilkan daftar umpan balik
    function nilaiForm(ids, salahPer, ul, api, pesanOk) {
        ids.forEach(function (k) { var e = ambil(k); e.classList.remove('salah', 'benar'); if (salahPer[k]) e.classList.add('salah'); });
        var pesan = ids.filter(function (k) { return salahPer[k]; }).map(function (k) { return ['err', salahPer[k]]; });
        if (pesan.length) { daftarTanggapan(ul, pesan); api.salah(); bunyikan('salah'); return false; }
        ids.forEach(function (k) { var e = ambil(k); e.classList.add('benar'); e.disabled = true; });
        daftarTanggapan(ul, [['ok', pesanOk]]); bunyikan('benar');
        return true;
    }

    // Tahap 1
    function tahapWan(wadah, api) {
        wadah.innerHTML = '<p>Router kelompok 1 baru direset. WAN ke R-ISP <code>10.10.10.1</code> memakai alamat <code>10.10.10.11/24</code> di ether1. LAN lab <code>192.168.10.0/24</code> di ether2 dengan router sebagai <code>.1</code>. Tulis alamat lengkap dengan prefix.</p>' +
            '<div class="wb-grid">' +
            jendela('IP › Addresses', '<label for="ad-wan">ether1 (WAN)</label>' + inp('ad-wan', 'a.b.c.d/prefix', 'text') + '<label for="ad-lan">ether2 (LAN)</label>' + inp('ad-lan', 'a.b.c.d/prefix', 'text')) +
            jendela('IP › Routes › New Route', '<label for="rt-dst">Dst. Address</label>' + inp('rt-dst', 'semua tujuan', 'text') + '<label for="rt-gw">Gateway</label>' + inp('rt-gw', 'alamat IP')) +
            jendela('IP › DNS Settings', '<label for="dns-srv">Servers</label>' + inp('dns-srv', 'pisahkan dengan koma', 'text') + '<span></span><label class="cek-satu" for="dns-remote"><input type="checkbox" id="dns-remote"> Allow Remote Requests</label>') +
            '</div><div class="deret-tombol"><button type="button" class="tombol tombol-tinta" id="tbl-wan">Apply</button></div><ul class="daftar-tanggapan" id="cek-wan" aria-live="polite"></ul>';
        ambil('tbl-wan').addEventListener('click', function () {
            var s = {};
            var wan = rapi(ambil('ad-wan').value), lan = rapi(ambil('ad-lan').value), dst = rapi(ambil('rt-dst').value), gw = rapi(ambil('rt-gw').value);
            if (wan === '10.10.10.11') s['ad-wan'] = 'ether1: tambahkan prefix, jadi 10.10.10.11/24.';
            else if (wan !== '10.10.10.11/24') s['ad-wan'] = 'ether1: alamat WAN kelompok 1 adalah 10.10.10.11 dengan prefix /24.';
            if (lan === '192.168.10.1') s['ad-lan'] = 'ether2: tambahkan prefix, jadi 192.168.10.1/24.';
            else if (lan !== '192.168.10.1/24') s['ad-lan'] = 'ether2: router menjadi gateway LAN, alamatnya 192.168.10.1/24.';
            if (dst !== '0.0.0.0/0') s['rt-dst'] = 'Dst. Address: default route untuk semua tujuan ditulis 0.0.0.0/0.';
            if (gw !== '10.10.10.1') s['rt-gw'] = 'Gateway: paket ke internet diserahkan ke R-ISP, 10.10.10.1.';
            var dns = rapi(ambil('dns-srv').value).split(',').filter(Boolean);
            if (!dns.length) s['dns-srv'] = 'Servers: isi minimal satu server DNS, misalnya 10.10.10.1 atau 8.8.8.8.';
            else if (!dns.every(validIP)) s['dns-srv'] = 'Servers: ada alamat yang tidak valid. Pisahkan dengan koma, misalnya 10.10.10.1,8.8.8.8.';
            else if (dns.indexOf('192.168.10.1') >= 0) s['dns-srv'] = 'Servers: 192.168.10.1 adalah router itu sendiri. Router harus bertanya ke DNS di luar, misalnya 10.10.10.1 atau 8.8.8.8.';
            else if (!dns.some(function (d) { return ['10.10.10.1', '8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1'].indexOf(d) >= 0; })) s['dns-srv'] = 'Servers: pakai DNS yang bisa dijangkau, misalnya 10.10.10.1 (R-ISP) atau 8.8.8.8.';
            if (!ambil('dns-remote').checked) s['dns-remote'] = 'Allow Remote Requests harus dicentang agar router mau menjawab DNS dari PC di LAN.';
            if (nilaiForm(['ad-wan', 'ad-lan', 'rt-dst', 'rt-gw', 'dns-srv', 'dns-remote'], s, ambil('cek-wan'), api,
                'Tersimpan: WAN 10.10.10.11/24, LAN 192.168.10.1/24, route 0.0.0.0/0 via 10.10.10.1, DNS ' + esc(dns.join(',')) + ' dengan allow-remote-requests=yes.')) {
                ambil('tbl-wan').disabled = true; api.selesai();
            }
        });
    }

    // Tahap 2
    function tahapLan(wadah, api) {
        wadah.innerHTML = '<p>Lab berisi <b>30 PC</b>. Gateway (.1) dan web server (.100) memakai alamat tetap, jadi jangan ikut dibagikan DHCP.</p><div class="wb-grid">' +
            jendela('IP › DHCP Server › DHCP Setup (ether2)', '<label for="dh-awal">Pool awal</label>' + inp('dh-awal', '192.168.10.?') + '<label for="dh-akhir">Pool akhir</label>' + inp('dh-akhir', '192.168.10.?') +
                '<label for="dh-gw">Gateway</label>' + inp('dh-gw', 'alamat IP') + '<label for="dh-dns">DNS Server</label>' + inp('dh-dns', 'alamat IP')) +
            jendela('IP › Firewall › NAT › New NAT Rule', '<label for="nt-chain">Chain</label>' + sel('nt-chain', [['srcnat', 'srcnat'], ['dstnat', 'dstnat']]) +
                '<label for="nt-out">Out. Interface</label>' + sel('nt-out', [['ether1', 'ether1 (WAN)'], ['ether2', 'ether2 (LAN)']]) +
                '<label for="nt-aksi">Action</label>' + sel('nt-aksi', [['accept', 'accept'], ['masquerade', 'masquerade'], ['dst-nat', 'dst-nat'], ['redirect', 'redirect']])) +
            '</div><div class="deret-tombol"><button type="button" class="tombol tombol-tinta" id="tbl-lan">Apply</button></div><ul class="daftar-tanggapan" id="cek-lan" aria-live="polite"></ul>';
        ambil('tbl-lan').addEventListener('click', function () {
            var s = {}, aw = rapi(ambil('dh-awal').value), ak = rapi(ambil('dh-akhir').value), gw = rapi(ambil('dh-gw').value), dns = rapi(ambil('dh-dns').value);
            var diLan = function (ip) { return validIP(ip) && ip.indexOf('192.168.10.') === 0; };
            if (!diLan(aw)) s['dh-awal'] = 'Pool awal: tulis alamat lengkap di 192.168.10.0/24, misalnya 192.168.10.11.';
            if (!diLan(ak)) s['dh-akhir'] = 'Pool akhir: tulis alamat lengkap di 192.168.10.0/24, misalnya 192.168.10.50.';
            if (!s['dh-awal'] && !s['dh-akhir']) {
                var a = keAngka(aw), b = keAngka(ak), oa = Number(aw.split('.')[3]), ob = Number(ak.split('.')[3]);
                if (oa === 0 || ob === 255 || oa === 255 || ob === 0) s['dh-awal'] = 'Pool: alamat network (.0) dan broadcast (.255) tidak bisa dibagikan.';
                else if (a > b) s['dh-awal'] = 'Pool: alamat awal harus lebih kecil dari alamat akhir.';
                else if (oa <= 1 && ob >= 1) s['dh-awal'] = 'Pool memuat gateway 192.168.10.1. Alamat itu bisa dibagikan ke PC dan bentrok.';
                else if (oa <= 100 && ob >= 100) s['dh-akhir'] = 'Pool memuat 192.168.10.100 milik web server. Nanti bisa bentrok dengan server.';
                else if (b - a + 1 < 30) s['dh-akhir'] = 'Pool hanya ' + (b - a + 1) + ' alamat, padahal lab berisi 30 PC.';
            }
            if (gw !== '192.168.10.1') s['dh-gw'] = 'Gateway DHCP: PC harus diarahkan ke alamat LAN router, 192.168.10.1.';
            if (['192.168.10.1', '8.8.8.8', '8.8.4.4', '1.1.1.1', '10.10.10.1'].indexOf(dns) < 0) s['dh-dns'] = 'DNS Server: arahkan ke router 192.168.10.1 (router sudah allow-remote-requests).';
            if (ambil('nt-chain').value !== 'srcnat') s['nt-chain'] = 'NAT Chain: alamat <b>asal</b> paket keluar yang diganti, jadi chain srcnat.';
            if (ambil('nt-out').value !== 'ether1') s['nt-out'] = 'Out. Interface: paket ke internet keluar lewat ether1 (WAN).';
            if (ambil('nt-aksi').value !== 'masquerade') s['nt-aksi'] = 'Action: pilih masquerade (alamat asal diganti IP ether1).';
            if (nilaiForm(['dh-awal', 'dh-akhir', 'dh-gw', 'dh-dns', 'nt-chain', 'nt-out', 'nt-aksi'], s, ambil('cek-lan'), api,
                'DHCP ' + esc(aw) + ' sampai ' + esc(ak) + ' (' + (keAngka(ak) - keAngka(aw) + 1) + ' alamat), gateway 192.168.10.1, DNS ' + esc(dns) + '. NAT: chain=srcnat out-interface=ether1 action=masquerade.' +
                (dns !== '192.168.10.1' ? ' Catatan: di praktik, DNS DHCP biasanya diarahkan ke router 192.168.10.1.' : ''))) {
                ambil('tbl-lan').disabled = true; api.selesai();
            }
        });
    }

    // Tahap 3: uji bertahap
    function tahapUji(wadah, api) {
        var UJI = [
            { t: 'ping 192.168.10.1', ip: '192.168.10.1', ttl: 64, ms: 1, jauh: 1 },
            { t: 'ping 10.10.10.1', ip: '10.10.10.1', ttl: 63, ms: 2, jauh: 2 },
            { t: 'ping 8.8.8.8', ip: '8.8.8.8', ttl: 116, ms: 21, jauh: 3 },
            { t: 'nslookup mikrotik.com', dns: true, jauh: 3 }
        ];
        wadah.innerHTML = '<p>Seperti di LKPD: uji dari PC <b>dari dekat ke jauh</b> dengan NAT aktif (urutan tombol sengaja diacak). Lalu lakukan juga <b>eksperimen tanpa NAT</b>: matikan NAT dan coba ping 8.8.8.8.</p>' +
            '<div class="deret-tombol"><button type="button" class="tombol tombol-mini" id="tbl-nat" aria-pressed="false">Matikan NAT (eksperimen)</button><span class="cap-info" id="lampu-nat">aturan NAT: enabled</span></div>' +
            '<div class="deret-tombol" id="tombol-uji"></div>' +
            '<div class="diorama" id="pg3"></div><pre class="terminal" id="term3" aria-live="polite"><span class="p">C:\\PC-Klien&gt;</span> _</pre>' +
            '<ul class="daftar-tanggapan" id="cek-uji" aria-live="polite"></ul>';
        var tombol = ambil('tombol-uji');
        kocok([0, 1, 2, 3]).forEach(function (i) { var b = bikin('button', 'tombol tombol-mini tombol-garis mono', UJI[i].t); b.type = 'button'; b.dataset.uji = i; tombol.appendChild(b); });
        var pg = bikinDiorama(ambil('pg3'), {
            lebar: 760, tinggi: 190, alt: 'PC klien, router kelompok, router ISP, dan internet',
            simpul: [
                { id: 'pc', x: 70, y: 95, jenis: 'pc', label: 'PC Klien', sub: '192.168.10.11' },
                { id: 'rk', x: 280, y: 95, jenis: 'router', label: 'R-Kelompok', sub: 'gateway .1' },
                { id: 'risp', x: 490, y: 95, jenis: 'isp', label: 'R-ISP', sub: '10.10.10.1' },
                { id: 'net', x: 690, y: 95, jenis: 'awan', label: 'Internet', sub: '8.8.8.8' }
            ],
            kabel: [['pc', 'rk', 'LAN'], ['rk', 'risp', 'WAN'], ['risp', 'net']],
            hp: { lebar: 380, tinggi: 330, pos: { pc: [80, 60], rk: [300, 60], risp: [300, 240], net: [80, 240] } },
            klik: function (id) { daftarTanggapan(ambil('cek-uji'), [['inf', { pc: 'PC mendapat IP 192.168.10.11 dari DHCP, gateway 192.168.10.1, DNS 192.168.10.1.', rk: 'R-Kelompok: NAT sekarang ' + (natAktif ? 'enabled' : 'disabled') + '.', risp: 'R-ISP tidak punya rute ke 192.168.10.0/24.', net: 'Server DNS publik 8.8.8.8.', paket: 'Paket ICMP echo request.' }[id] || '']]); }
        });
        var natAktif = true, urutKe = 0, urutBeres = false, eksperimen = false, jalan = false, term = ambil('term3');
        function lampu() {
            ambil('tbl-nat').setAttribute('aria-pressed', String(!natAktif));
            ambil('tbl-nat').textContent = natAktif ? 'Matikan NAT (eksperimen)' : 'Aktifkan NAT lagi';
            ambil('lampu-nat').textContent = 'aturan NAT: ' + (natAktif ? 'enabled' : 'disabled');
            ambil('lampu-nat').style.background = natAktif ? 'var(--hijau-muda)' : 'var(--merah-muda)';
        }
        ambil('tbl-nat').addEventListener('click', function () { if (jalan) return; natAktif = !natAktif; if (!urutBeres) urutKe = 0; lampu(); pg.bersih(); });
        var JALUR = ['pc', 'rk', 'risp', 'net'];
        function animasi(u, ok) {
            pg.bersih(); pg.paketDi('pc', u.dns ? 'DNS?' : 'ping');
            var p = Promise.resolve(), sampai = u.dns ? 1 : u.jauh;
            // ping tanpa NAT: paket keluar, tetapi balasan berhenti di R-ISP
            for (var i = 1; i <= sampai; i++) (function (i) { p = p.then(function () { return pg.kirim(JALUR[i], 450, ok ? 'nyala-hijau' : ''); }); })(i);
            if (u.dns) {
                // PC bertanya ke router, router yang bertanya ke internet
                p = p.then(function () { pg.label('router bertanya', 'nat'); return pg.kirim('risp', 450, 'nyala-hijau'); }).then(function () { return pg.kirim('net', 450, 'nyala-hijau'); })
                    .then(function () { pg.label('jawaban', 'balas'); return pg.kirim('risp', 400); }).then(function () { return pg.kirim('rk', 400); }).then(function () { return pg.kirim('pc', 400); })
                    .then(function () { pg.tandai('pc', 'sampai'); });
                return p;
            }
            if (ok) {
                p = p.then(function () { pg.label('reply', 'balas'); });
                for (var j = sampai - 1; j >= 0; j--) (function (j) { p = p.then(function () { return pg.kirim(JALUR[j], 350); }); })(j);
                return p.then(function () { pg.tandai('pc', 'sampai'); });
            }
            return p.then(function () { pg.label('balasan ke 192.168.10.11', 'gagal'); return pg.kirim('risp', 350); }).then(function () { pg.silang('risp'); pg.nyalakan('rk', 'risp', 'nyala-merah'); });
        }
        function keluaran(u, ok) {
            if (u.dns) return 'Server:  router.lan\nAddress:  192.168.10.1\n\nNon-authoritative answer:\nName:    mikrotik.com\nAddress:  159.148.147.251';
            return ok ? 'Reply from ' + u.ip + ': bytes=32 time=' + u.ms + 'ms TTL=' + u.ttl + '\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'
                : '<span class="gagal">Request timed out.\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)</span>';
        }
        tombol.addEventListener('click', function (e) {
            var b = e.target.closest('[data-uji]'); if (!b || jalan) return;
            var i = Number(b.dataset.uji), u = UJI[i], pesan = null;
            if (natAktif && !urutBeres && i > urutKe) {
                api.salah(); bunyikan('salah');
                daftarTanggapan(ambil('cek-uji'), [['err', 'Belum urut. SOP: uji dari dekat ke jauh. Uji berikutnya seharusnya <b class="mono">' + UJI[urutKe].t + '</b>.']]);
                return;
            }
            var ok = u.dns || u.jauh === 1 || natAktif;
            jalan = true;
            term.innerHTML = '<span class="p">C:\\PC-Klien&gt;</span> ' + u.t + '\n…';
            animasi(u, ok).then(function () {
                term.innerHTML = '<span class="p">C:\\PC-Klien&gt;</span> ' + u.t + '\n' + keluaran(u, ok);
                if (natAktif && !urutBeres && i === urutKe) {
                    urutKe++;
                    pesan = ['ok', 'Uji ' + urutKe + ' dari 4 berhasil: ' + u.t + '.'];
                    if (urutKe === 4) { urutBeres = true; pesan = ['ok', 'Uji bertahap dengan NAT lengkap dan berurutan.' + (eksperimen ? '' : ' Sekarang lakukan eksperimen tanpa NAT.')]; }
                    bunyikan('benar');
                } else if (!natAktif) {
                    if (i === 2) { eksperimen = true; pesan = ['inf', 'Terbukti: tanpa NAT, ping 8.8.8.8 dari PC gagal walaupun router sendiri bisa ke internet. Balasan untuk alamat privat tidak tahu jalan pulang.']; }
                    else if (i === 1) pesan = ['inf', 'Tanpa NAT bahkan ping ke 10.10.10.1 gagal: R-ISP tidak punya rute ke 192.168.10.0/24.'];
                    else if (i === 3) pesan = ['inf', 'nslookup tetap berhasil tanpa NAT, karena yang bertanya ke DNS di internet adalah router, bukan PC.'];
                    else pesan = ['inf', 'Gateway LAN tetap terjangkau karena satu jaringan dengan PC.'];
                    if (urutBeres && !eksperimen) pesan[1] += ' Eksperimen yang diminta: ping 8.8.8.8 tanpa NAT.';
                } else pesan = ['inf', 'Uji ulang ' + u.t + ' berhasil.'];
                if (urutBeres && eksperimen) {
                    pesan = ['ok', 'Uji bertahap dan eksperimen tanpa NAT selesai. Kesimpulan: router bisa ke internet sendiri, tetapi PC di LAN butuh NAT.'];
                    if (!natAktif) { natAktif = true; lampu(); }
                }
                daftarTanggapan(ambil('cek-uji'), [pesan]);
                jalan = false;
                if (urutBeres && eksperimen) api.selesai();
            });
        });
        lampu();
    }

    // Tahap 4: kasus internet mati
    function tahapKasus(wadah, api) {
        var S = ['NAT masquerade belum ada atau out-interface salah', 'DNS belum diatur atau Allow Remote Requests mati', 'Default route hilang', 'IP/gateway PC diisi manual dengan salah', 'Filter forward memblokir LAN', 'Gangguan di sisi ISP'];
        var H = 'Ikuti SOP: siapa yang terdampak (satu PC atau semua), dan uji mana yang pertama gagal?';
        wadah.innerHTML = '<p>Keluhan masuk dari beberapa ruang. Tentukan penyebab yang paling mungkin berdasarkan data ujinya.</p><div id="kasus"></div>';
        deretPilihan(ambil('kasus'), [
            { s: 'Semua PC bisa ping 8.8.8.8, tetapi situs web tidak terbuka. nslookup dari PC menjawab "Server failed".', o: S, b: 1, j: 'Ping ke IP berhasil berarti route dan NAT benar; yang gagal penerjemahan nama, yaitu DNS.', h: H },
            { s: 'Hanya PC nomor 7 yang tidak bisa internet. ipconfig menunjukkan IP 192.168.1.50 dengan gateway 192.168.1.1.', o: S, b: 3, j: 'Hanya satu PC dan alamatnya di luar 192.168.10.0/24: IP diisi manual. Ubah ke DHCP.', h: H },
            { s: 'Router bisa ping 8.8.8.8. Semua PC bisa ping 192.168.10.1, tetapi gagal ping 10.10.10.1 dan 8.8.8.8. Di IP › Firewall › NAT, aturan masquerade memakai out-interface=ether2.', o: S, b: 0, j: 'Paket PC keluar lewat ether1, jadi aturan dengan out-interface=ether2 tidak pernah cocok. Ubah ke ether1.', h: H },
            { s: 'Router dan semua PC gagal ping 8.8.8.8. Router masih bisa ping 10.10.10.1, dan IP › Routes tidak berisi 0.0.0.0/0.', o: S, b: 2, j: 'Tanpa 0.0.0.0/0, router tidak tahu harus menyerahkan paket ke mana. Tambahkan lagi ke 10.10.10.1.', h: H },
            { s: 'Router bisa ping 8.8.8.8, semua PC tidak. Aturan masquerade sudah benar (out-interface=ether1) tetapi counter Packets-nya diam, sedangkan aturan paling atas di IP › Firewall › Filter Rules (chain=forward action=drop) counternya terus naik.', o: S, b: 4, j: 'Paket PC dibuang di chain forward sebelum sempat keluar. Nonaktifkan atau hapus aturan drop itu.', h: H },
            { s: 'Router bisa ping 10.10.10.1, tetapi router dan PC tidak bisa ping 8.8.8.8. Default route 0.0.0.0/0 ada dan aktif (flag A), NAT dan DNS benar.', o: S, b: 5, j: 'Konfigurasi sendiri sudah benar sampai gateway ISP, jadi gangguan ada di sisi ISP. Kumpulkan data uji lalu laporkan.', h: H }
        ], api, api.selesai);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bukaLoket({
            id: 'loket3', batas: [2, 6], target: 540,
            cerita: 'Router lab baru dipasang. Jadikan router itu <b>internet gateway</b> untuk seluruh PC lab, uji seperti teknisi sungguhan, lalu tangani keluhan "internet mati" sesuai SOP.',
            tujuan: ['Mengonfigurasi WAN, default route, DNS, DHCP server, dan NAT masquerade.', 'Menguji koneksi dari dekat ke jauh dan membuktikan peran NAT.', 'Menganalisis penyebab gangguan internet gateway dari data uji.'],
            tahap: [
                { judul: 'Alamat, route, dan DNS', petunjuk: 'Isi ketiga jendela, lalu tekan Apply.', buat: tahapWan,
                    bantuan: '<ul><li>ether1: <code>10.10.10.11/24</code>, ether2: <code>192.168.10.1/24</code></li><li>Route: Dst. Address <code>0.0.0.0/0</code>, Gateway <code>10.10.10.1</code></li><li>DNS: <code>10.10.10.1,8.8.8.8</code> dan centang Allow Remote Requests</li></ul>' },
                { judul: 'DHCP server dan NAT', petunjuk: 'Pool harus cukup 30 PC tanpa memuat .1 dan .100.', buat: tahapLan,
                    bantuan: '<ul><li>Pool contoh: <code>192.168.10.11</code> sampai <code>192.168.10.50</code> (40 alamat)</li><li>Gateway dan DNS untuk PC: <code>192.168.10.1</code></li><li>NAT: chain <b>srcnat</b>, out-interface <b>ether1</b>, action <b>masquerade</b></li></ul>' },
                { judul: 'Uji dari PC, dari dekat ke jauh', petunjuk: 'Uji berurutan dengan NAT aktif, lalu eksperimen tanpa NAT.', buat: tahapUji,
                    bantuan: '<p>Urutan SOP: <b>ping 192.168.10.1</b> (gateway LAN) → <b>ping 10.10.10.1</b> (gateway ISP) → <b>ping 8.8.8.8</b> → <b>nslookup mikrotik.com</b>. Setelah itu tekan "Matikan NAT" dan coba <b>ping 8.8.8.8</b>.</p>' },
                { judul: 'Kasus "internet mati"', petunjuk: 'Pecahkan keenam kasus.', buat: tahapKasus,
                    bantuan: '<ul><li>Ping IP berhasil, nama gagal → DNS</li><li>Hanya satu PC → konfigurasi PC</li><li>Router bisa, PC tidak → NAT atau filter forward (lihat counter)</li><li>Router pun gagal, rute kosong → default route</li><li>Semua benar sampai 10.10.10.1 → ISP</li></ul>' }
            ]
        });
    });
})();
