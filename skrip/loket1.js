(function () {
    var esc = amankan;

    // apakah ip berada di jaringan/prefix
    function keAngka(ip) { return ip.split('.').reduce(function (a, o) { return a * 256 + Number(o); }, 0); }
    function dalam(ip, net, pre) { var blok = Math.pow(2, 32 - pre); return Math.floor(keAngka(ip) / blok) === Math.floor(keAngka(net) / blok); }
    function privat(ip) { return dalam(ip, '10.0.0.0', 8) || dalam(ip, '172.16.0.0', 12) || dalam(ip, '192.168.0.0', 16); }

    // Tahap 1: perjalanan ping
    function tahapPing(wadah, api) {
        wadah.innerHTML =
            '<div class="deret-tombol" role="group" aria-label="Mode router">' +
            '<button type="button" class="tombol tombol-mini" id="mode-tanpa" aria-pressed="true">Tanpa NAT</button>' +
            '<button type="button" class="tombol tombol-mini tombol-garis" id="mode-dengan" aria-pressed="false">Dengan NAT masquerade</button>' +
            '<button type="button" class="tombol tombol-stempel" id="tbl-kirim">' + ikonCap('amplop') + ' Kirim ping</button></div>' +
            '<div class="diorama" id="pg1"></div>' +
            '<div class="kartu-paket" id="kp1" aria-live="polite"><b>Paket:</b> <span>belum dikirim. Pilih mode lalu tekan Kirim ping.</span></div>' +
            '<p class="petunjuk">' + ikonCap('info', 'ikon') + ' Klik perangkat di gambar untuk melihat isinya: PC (ipconfig), R-Kelompok (buku tamu), R-ISP (tabel routing). Klik amplop untuk membaca labelnya.</p>' +
            '<div id="info1" class="tanggapan" aria-live="polite"></div>' +
            '<div class="tabel-gulir"><table class="tabel-resi" id="ct1"><caption class="sr-only">Buku tamu router</caption><thead><tr><th>Buku tamu R-Kelompok (connection tracking)</th></tr></thead><tbody><tr><td>belum ada koneksi tercatat</td></tr></tbody></table></div>' +
            '<p class="catatan" id="syarat1">Jalankan animasi dalam <b>kedua</b> mode (tanpa NAT dan dengan NAT) untuk membuka soal.</p>' +
            '<div id="soal1"></div>';

        var pakaiNat = false, jalan = false, sudah = { tanpa: false, dengan: false }, soalMuncul = false;
        var kp = ambil('kp1'), info = ambil('info1');
        var pg = bikinDiorama(ambil('pg1'), {
            lebar: 760, tinggi: 190, alt: 'PC, router kelompok, router ISP, dan server 8.8.8.8',
            simpul: [
                { id: 'pc', x: 70, y: 95, jenis: 'pc', label: 'PC Klien', sub: '192.168.10.11' },
                { id: 'rk', x: 280, y: 95, jenis: 'router', label: 'R-Kelompok', sub: 'WAN 10.10.10.11' },
                { id: 'risp', x: 490, y: 95, jenis: 'isp', label: 'R-ISP', sub: '10.10.10.1' },
                { id: 'net', x: 690, y: 95, jenis: 'awan', label: 'Server DNS', sub: '8.8.8.8' }
            ],
            kabel: [['pc', 'rk', 'kabel LAN'], ['rk', 'risp', 'kabel WAN'], ['risp', 'net', 'internet']],
            hp: { lebar: 380, tinggi: 330, pos: { pc: [80, 60], rk: [300, 60], risp: [300, 240], net: [80, 240] } },
            klik: function (id) {
                if (id === 'pc') kasihTanggapan(info, 'info', '<b>PC Klien</b> (ipconfig): IPv4 192.168.10.11, mask 255.255.255.0, default gateway 192.168.10.1. Alamat ini <b>privat</b>, hanya dikenal di dalam LAN.');
                else if (id === 'rk') { kasihTanggapan(info, 'info', '<b>R-Kelompok</b> bertugas seperti petugas loket ekspedisi. Isi buku tamunya ada di tabel di bawah. ' + (pakaiNat ? 'Mode sekarang: NAT masquerade aktif.' : 'Mode sekarang: tanpa NAT, alamat asal tidak diganti.')); ambil('ct1').scrollIntoView({ block: 'nearest' }); }
                else if (id === 'risp') kasihTanggapan(info, 'info', '<b>R-ISP</b> (tabel routing): 10.10.10.0/24 lewat ether2, 0.0.0.0/0 ke internet. <b>Tidak ada</b> rute ke 192.168.10.0/24, jadi R-ISP tidak tahu jalan ke LAN kelompok.');
                else if (id === 'net') kasihTanggapan(info, 'info', '<b>Server 8.8.8.8</b> hanya melihat alamat asal di paket yang diterimanya, lalu membalas ke alamat itu.');
                else if (id === 'paket') kasihTanggapan(info, 'info', 'Label amplop sekarang: <b>' + esc(kp.textContent.replace('Paket:', '').trim()) + '</b>');
            }
        });

        function setMode(nat) {
            pakaiNat = nat;
            ambil('mode-tanpa').setAttribute('aria-pressed', String(!nat)); ambil('mode-tanpa').classList.toggle('tombol-garis', nat);
            ambil('mode-dengan').setAttribute('aria-pressed', String(nat)); ambil('mode-dengan').classList.toggle('tombol-garis', !nat);
        }
        ambil('mode-tanpa').addEventListener('click', function () { if (!jalan) setMode(false); });
        ambil('mode-dengan').addEventListener('click', function () { if (!jalan) setMode(true); });

        function kartu(posisi, dari, ke, ket) {
            kp.innerHTML = '<b>' + posisi + ':</b> <span>dari <b class="mono">' + dari + '</b></span><span>ke <b class="mono">' + ke + '</b></span>' + (ket ? '<span class="ket">' + ket + '</span>' : '');
        }
        function tabelCt(baris, sorot) {
            var tb = ambil('ct1');
            if (!baris) { tb.innerHTML = '<caption class="sr-only">Buku tamu router</caption><thead><tr><th>Buku tamu R-Kelompok (connection tracking)</th></tr></thead><tbody><tr><td>tidak ada catatan: tanpa NAT, router hanya meneruskan paket</td></tr></tbody>'; return; }
            tb.innerHTML = '<caption class="sr-only">Buku tamu router</caption><thead><tr><th>Src. Address</th><th>Dst. Address</th><th>Proto</th><th>Diterjemahkan jadi</th></tr></thead><tbody><tr class="baru' + (sorot ? ' sorot' : '') + '"><td class="mono">192.168.10.11</td><td class="mono">8.8.8.8</td><td>icmp</td><td class="mono">10.10.10.11</td></tr></tbody>';
        }

        function kirim() {
            if (jalan) return; jalan = true;
            ambil('tbl-kirim').disabled = true; info.innerHTML = '';
            pg.bersih();
            ambil('ct1').innerHTML = '<caption class="sr-only">Buku tamu router</caption><thead><tr><th>Buku tamu R-Kelompok (connection tracking)</th></tr></thead><tbody><tr><td>belum ada koneksi tercatat</td></tr></tbody>';
            pg.tandai('pc', 'aktif'); pg.paketDi('pc', 'dari 192.168.10.11');
            kartu('Di PC', '192.168.10.11', '8.8.8.8', 'PC mengirim ping (ICMP echo request).');
            var p = tunggu(400).then(function () { return pg.kirim('rk', 800); });
            if (pakaiNat) {
                p = p.then(function () { return pg.cap('rk', 'NAT'); })
                    .then(function () { pg.label('dari 10.10.10.11', 'nat'); tabelCt(true); kartu('Keluar ether1 (kabel WAN)', '10.10.10.11', '8.8.8.8', 'Masquerade mengganti alamat asal dengan IP ether1, lalu mencatatnya di buku tamu.'); return tunggu(500); })
                    .then(function () { return pg.kirim('risp', 800); })
                    .then(function () { return pg.kirim('net', 800); })
                    .then(function () { pg.tandai('net', 'sampai'); pg.label('ke 10.10.10.11', 'balas'); kartu('Balasan dari server', '8.8.8.8', '10.10.10.11', 'Server membalas ke alamat yang ia lihat: alamat WAN router.'); return tunggu(700); })
                    .then(function () { return pg.kirim('risp', 800); })
                    .then(function () { return pg.kirim('rk', 800); })
                    .then(function () { tabelCt(true, true); return pg.cap('rk', 'CEK'); })
                    .then(function () { pg.label('ke 192.168.10.11', 'balas'); kartu('Masuk ether2 (kabel LAN)', '8.8.8.8', '192.168.10.11', 'Router mencocokkan balasan dengan buku tamu lalu mengembalikan tujuan ke PC yang meminta.'); return tunggu(500); })
                    .then(function () { return pg.kirim('pc', 800); })
                    .then(function () { pg.tandai('pc', 'sampai'); kasihTanggapan(info, 'benar', '<b>Reply from 8.8.8.8.</b> Dengan NAT, balasan pulang ke PC karena server membalas ke alamat WAN yang bisa dijangkau, dan router ingat siapa yang meminta.'); bunyikan('benar'); sudah.dengan = true; });
            } else {
                p = p.then(function () { pg.label('dari 192.168.10.11'); kartu('Keluar ether1 (kabel WAN)', '192.168.10.11', '8.8.8.8', 'Tanpa NAT, router hanya meneruskan. Alamat asal tetap alamat privat PC.'); tabelCt(null); return tunggu(600); })
                    .then(function () { return pg.kirim('risp', 800); })
                    .then(function () { return pg.kirim('net', 800); })
                    .then(function () { pg.label('ke 192.168.10.11', 'balas'); kartu('Balasan dari server', '8.8.8.8', '192.168.10.11', 'Server membalas ke alamat privat 192.168.10.11.'); return tunggu(700); })
                    .then(function () { return pg.kirim('risp', 800); })
                    .then(function () { pg.label('tak ada rute!', 'gagal'); pg.silang('risp'); kartu('Dibuang di R-ISP', '8.8.8.8', '192.168.10.11', 'R-ISP tidak punya rute ke 192.168.10.0/24, jadi balasan dibuang.'); bunyikan('salah'); return tunggu(400); })
                    .then(function () { kasihTanggapan(info, 'salah', '<b>Request timed out.</b> Balasan tidak tahu jalan pulang. Alamat privat tidak dirutekan di luar LAN.'); sudah.tanpa = true; });
            }
            p.then(function () {
                jalan = false; ambil('tbl-kirim').disabled = false;
                if (sudah.tanpa && sudah.dengan && !soalMuncul) munculkanSoal();
                else if (!soalMuncul) ambil('syarat1').innerHTML = 'Bagus. Sekarang coba mode <b>' + (sudah.tanpa ? 'Dengan NAT masquerade' : 'Tanpa NAT') + '</b> juga.';
            });
        }
        ambil('tbl-kirim').addEventListener('click', kirim);

        function munculkanSoal() {
            soalMuncul = true;
            ambil('syarat1').innerHTML = 'Kedua mode sudah dicoba. Jawab soal di bawah. Kamu tetap boleh memutar ulang animasinya.';
            deretPilihan(ambil('soal1'), [
                { s: 'Tanpa NAT, balasan dari 8.8.8.8 hilang di…', o: ['PC Klien', 'R-Kelompok', 'R-ISP, karena tidak ada rute ke 192.168.10.0/24', 'Server 8.8.8.8'], b: 2,
                    j: 'Alamat privat tidak dirutekan di luar LAN, jadi R-ISP membuang balasannya.', h: 'Putar lagi mode Tanpa NAT dan lihat di perangkat mana amplop diberi tanda silang.' },
                { s: 'Dengan masquerade, alamat asal paket saat keluar ether1 menjadi…', o: ['192.168.10.11', '10.10.10.11', '10.10.10.1', '8.8.8.8'], b: 1,
                    j: 'Masquerade memakai IP interface keluar, yaitu alamat WAN 10.10.10.11.', h: 'Masquerade memakai alamat milik interface tempat paket keluar (ether1).' },
                { s: 'Server 8.8.8.8 mengirim balasan ke alamat…', o: ['10.10.10.11', '192.168.10.11', '192.168.10.1', '10.10.10.200'], b: 0,
                    j: 'Server hanya melihat alamat asal di paket, yaitu alamat WAN router, jadi membalas ke 10.10.10.11.', h: 'Server membalas ke alamat asal yang tertulis di paket saat paket tiba.' },
                { s: 'Yang mengubah tujuan balasan kembali menjadi 192.168.10.11 adalah…', o: ['R-ISP', 'Server 8.8.8.8', 'PC Klien sendiri', 'R-Kelompok, berdasarkan catatan connection tracking'], b: 3,
                    j: 'Router mencocokkan balasan dengan buku tamunya lalu mengantarnya ke PC yang meminta.', h: 'Siapa yang memegang buku tamu?' },
                { s: 'Di kantor ekspedisi, petugas loket mengganti alamat pengirim dengan alamat kantor dan mencatatnya di buku tamu. Di jaringan, petugas loket itu adalah…', o: ['PC Klien', 'Router dengan NAT (R-Kelompok)', 'Kabel UTP', 'Server DNS'], b: 1,
                    j: 'Router NAT mengganti alamat asal (srcnat) dan mencatat koneksi di connection tracking.', h: 'Petugas ini berdiri di perbatasan LAN dan internet.' }
            ], api, api.selesai);
        }
        setMode(false);
    }

    // Tahap 2: privat atau publik
    var POOL = ['192.168.50.10', '172.32.10.1', '10.20.30.40', '8.8.4.4', '172.16.5.1', '192.169.1.1', '11.0.0.5', '172.31.200.9',
        '36.86.63.182', '10.255.0.1', '172.15.0.9', '192.168.0.254', '1.1.1.1', '172.20.1.1', '192.168.100.1', '9.255.255.255', '114.4.5.6', '193.168.1.1'];
    var JELAS = {
        '172.32.10.1': 'publik. Rentang privat kelas B hanya 172.16.0.0 sampai 172.31.255.255.',
        '172.15.0.9': 'publik. Oktet kedua 15 masih di bawah 16, jadi di luar 172.16.0.0/12.',
        '192.169.1.1': 'publik. Oktet kedua 169, bukan 168.',
        '193.168.1.1': 'publik. Oktet pertama 193, bukan 192.',
        '11.0.0.5': 'publik. Rentang privat kelas A hanya 10.x.x.x.',
        '9.255.255.255': 'publik. Oktet pertama 9, bukan 10.',
        '172.31.200.9': 'privat. Masih di dalam 172.16.0.0/12 (172.16 sampai 172.31).',
        '8.8.4.4': 'publik. Ini DNS publik milik Google.',
        '1.1.1.1': 'publik. Ini DNS publik milik Cloudflare.',
        '36.86.63.182': 'publik. Alamat yang diberikan ISP di internet.',
        '114.4.5.6': 'publik. Di luar ketiga rentang RFC 1918.'
    };
    function tahapIp(wadah, api) {
        wadah.innerHTML = '<p class="catatan">Rentang privat (RFC 1918): <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code> (172.16.0.0 sampai 172.31.255.255), dan <code>192.168.0.0/16</code>. Teliti batas akhirnya!</p><div id="srt1"></div>';
        var pilih = kocok(POOL).slice(0, 10);
        // pastikan minimal 4 privat dan 4 publik supaya seimbang
        var np = pilih.filter(privat).length;
        if (np < 4 || np > 6) pilih = kocok(POOL.filter(privat)).slice(0, 5).concat(kocok(POOL.filter(function (x) { return !privat(x); })).slice(0, 5));
        pilahKartu(ambil('srt1'), {
            item: pilih.map(function (ip, i) { return { id: 'a' + i, t: ip }; }),
            bin: [{ id: 'privat', t: 'IP privat', k: 'RFC 1918, hanya berlaku di LAN', kelas: 'hijau' }, { id: 'publik', t: 'IP publik', k: 'unik di internet, dari ISP' }],
            benar: function (it) { return privat(it.t) ? 'privat' : 'publik'; },
            jelas: function (it) {
                if (JELAS[it.t]) return JELAS[it.t];
                return 'privat. Termasuk rentang ' + (dalam(it.t, '10.0.0.0', 8) ? '10.0.0.0/8.' : dalam(it.t, '172.16.0.0', 12) ? '172.16.0.0/12.' : '192.168.0.0/16.');
            },
            petunjuk: 'Bandingkan oktet pertama dan kedua dengan ketiga rentang RFC 1918.'
        }, api, api.selesai);
    }

    // Tahap 3: membaca buku tamu
    function tahapCt(wadah, api) {
        var BARIS = [
            ['192.168.10.11:51000', '8.8.8.8:53', 'udp', '10.10.10.11:51000'],
            ['192.168.10.12:51544', '103.10.20.1:443', 'tcp', '10.10.10.11:51544'],
            ['192.168.10.13:51000', '8.8.8.8:53', 'udp', '10.10.10.11:62001'],
            ['192.168.10.14:49200', '151.101.1.69:443', 'tcp', '10.10.10.11:49200']
        ];
        wadah.innerHTML = '<p>Empat PC sedang memakai internet. Ini isi <b>IP › Firewall › Connections</b> di R-Kelompok. Kolom <b>Reply Dst. Address</b> adalah alamat yang dipakai server saat membalas. Klik baris untuk menandainya.</p>' +
            '<div class="jendela"><div class="jendela-judul"><span>Firewall › Connections</span><span aria-hidden="true">▢ ✕</span></div><div class="jendela-isi"><div class="tabel-gulir"><table class="tabel-resi" id="tabel-ct"><thead><tr><th>#</th><th>Src. Address</th><th>Dst. Address</th><th>Proto</th><th>Reply Dst. Address</th></tr></thead><tbody>' +
            BARIS.map(function (b, i) { return '<tr tabindex="0"><td>' + (i + 1) + '</td><td class="mono">' + b[0] + '</td><td class="mono">' + b[1] + '</td><td>' + b[2] + '</td><td class="mono">' + b[3] + '</td></tr>'; }).join('') +
            '</tbody></table></div></div></div><div id="soal-ct"></div>';
        var tb = ambil('tabel-ct');
        tb.addEventListener('click', function (e) { var tr = e.target.closest('tbody tr'); if (tr) { tr.classList.toggle('sorot'); bunyikan('klik'); } });
        tb.addEventListener('keydown', function (e) { var tr = e.target.closest('tbody tr'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tr.classList.toggle('sorot'); } });
        var T = ['PC 192.168.10.11', 'PC 192.168.10.12', 'PC 192.168.10.13', 'PC 192.168.10.14', 'Dibuang (tidak ada di buku tamu)'];
        var H = 'Cari baris yang kolom Reply Dst. Address-nya sama persis dengan alamat:port tujuan balasan.';
        deretPilihan(ambil('soal-ct'), [
            { s: 'Balasan dari <code>103.10.20.1:443</code> ke <code>10.10.10.11:51544</code> diantar ke…', o: T, b: 1, j: 'Cocok dengan baris 2, jadi diantar ke 192.168.10.12.', h: H },
            { s: 'Balasan dari <code>8.8.8.8:53</code> ke <code>10.10.10.11:62001</code> diantar ke…', o: T, b: 2, j: 'Baris 3. PC .13 memakai port asal 51000 yang sudah dipakai PC .11 ke tujuan yang sama, jadi router menggantinya dengan port 62001.', h: H },
            { s: 'Balasan dari <code>45.60.1.9:443</code> ke <code>10.10.10.11:40000</code> diantar ke…', o: T, b: 4, j: 'Tidak ada koneksi yang cocok di buku tamu, jadi paket tidak diteruskan ke LAN. Inilah sebabnya pihak luar tidak bisa sembarangan masuk.', h: H },
            { s: 'Balasan dari <code>151.101.1.69:443</code> ke <code>10.10.10.11:49200</code> diantar ke…', o: T, b: 3, j: 'Baris 4, jadi diantar ke 192.168.10.14.', h: H },
            { s: 'Mengapa baris 3 memakai port <code>62001</code>, bukan 51000?', o: ['Port 51000 milik PC .13 rusak', 'Supaya balasan untuk PC .11 dan PC .13 tidak tertukar', 'Karena PC .13 memakai DNS lain', 'Karena R-ISP meminta port baru'], b: 1,
                j: 'PC .11 sudah memakai 10.10.10.11:51000 ke 8.8.8.8:53. Kalau PC .13 juga memakai port itu, balasannya akan sama persis, jadi router memberi port lain.', h: 'Bandingkan baris 1 dan baris 3: tujuannya sama, port asalnya juga sama.' }
        ], api, api.selesai);
    }

    document.addEventListener('DOMContentLoaded', function () {
        bukaLoket({
            id: 'loket1', batas: [2, 6], target: 420,
            cerita: 'Kamu kurir baru di Ekspedisi NAT. Surat (paket data) dari PC di lab harus sampai ke internet <b>dan pulang lagi</b>. Router kelompok berperan sebagai petugas loket yang mengganti alamat pengirim dan mencatat semuanya di buku tamu.',
            tujuan: ['Menjelaskan mengapa balasan tidak bisa pulang tanpa NAT.', 'Membedakan IP privat (RFC 1918) dan IP publik.', 'Membaca tabel connection tracking untuk menentukan ke mana balasan diantar.'],
            tahap: [
                { judul: 'Perjalanan ping dengan dan tanpa NAT', petunjuk: 'Pilih mode, kirim ping, lalu perhatikan label alamat pada amplop di setiap kabel.', buat: tahapPing,
                    bantuan: '<p>Bandingkan label amplop di <b>kabel WAN</b> pada kedua mode. Tanpa NAT alamat asalnya tetap <code>192.168.10.11</code>, dengan NAT berubah menjadi <code>10.10.10.11</code>.</p><p>Balasan selalu dikirim ke alamat asal yang dilihat server. R-ISP tidak punya rute ke 192.168.10.0/24.</p>' },
                { judul: 'Privat atau publik?', petunjuk: 'Seret setiap alamat ke rak yang tepat. Di HP: ketuk kartunya, lalu ketuk raknya.', buat: tahapIp,
                    bantuan: '<p>Privat hanya bila:</p><ul><li>oktet pertama <b>10</b>, atau</li><li>oktet pertama <b>172</b> dan oktet kedua <b>16 sampai 31</b>, atau</li><li>dua oktet pertama <b>192.168</b>.</li></ul><p>Contoh jebakan: 172.32.x.x dan 192.169.x.x itu publik.</p>' },
                { judul: 'Membaca buku tamu router', petunjuk: 'Tentukan ke mana router mengantar setiap balasan.', buat: tahapCt,
                    bantuan: '<p>Lihat alamat <b>dan port</b> tujuan balasan (misalnya <code>10.10.10.11:62001</code>), lalu cari nilai yang sama di kolom <b>Reply Dst. Address</b>. Kolom Src. Address pada baris itu adalah PC pemiliknya. Bila tidak ada yang cocok, balasan tidak diteruskan.</p>' }
            ]
        });
    });
})();
