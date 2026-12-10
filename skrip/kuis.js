document.addEventListener('DOMContentLoaded', function () {
    var $ = ambil, esc = amankan;   // biar pendek

    var BANK_PG = [
        { s: 'Alamat berikut yang termasuk alamat IP privat menurut RFC 1918 adalah…', o: ['192.168.50.10', '172.32.10.1', '11.0.0.5', '200.10.5.1', '8.8.4.4'], b: 0,
            j: '192.168.50.10 masuk rentang 192.168.0.0/16. 172.32.x.x sudah di luar 172.16.0.0/12, dan 11.x.x.x di luar 10.0.0.0/8.' },
        { s: 'Fungsi utama NAT pada router internet gateway sekolah adalah…', o: ['Menerjemahkan alamat privat LAN menjadi alamat WAN agar dapat berkomunikasi dengan internet', 'Membagi bandwidth secara adil', 'Memberikan IP otomatis kepada klien', 'Memblokir situs negatif', 'Memperkuat sinyal WiFi'], b: 0,
            j: 'NAT mengganti alamat asal privat dengan alamat WAN sehingga balasan dari internet bisa kembali.' },
        { s: 'Perbedaan masquerade dan src-nat yang benar adalah…', o: ['Masquerade otomatis memakai IP interface keluar sehingga cocok untuk WAN dinamis, sedangkan src-nat memakai IP tetap yang ditulis', 'Masquerade dipakai pada chain dstnat', 'src-nat tidak memerlukan alamat terjemahan', 'Masquerade hanya berlaku untuk IPv6', 'Keduanya tidak berbeda sama sekali'], b: 0,
            j: 'Keduanya di chain srcnat. Masquerade membaca IP interface keluar; src-nat memakai to-addresses tetap.' },
        { s: 'Chain yang dipakai untuk membuat port forwarding pada MikroTik adalah…', o: ['dstnat', 'srcnat', 'forward', 'input', 'output'], b: 0,
            j: 'Port forwarding mengubah tujuan paket yang masuk, jadi memakai chain dstnat dengan action dst-nat.' },
        { s: 'PC dapat ping 8.8.8.8 tetapi tidak dapat membuka google.com di browser. Penyebab yang paling mungkin adalah…', o: ['DNS belum diatur atau allow-remote-requests mati', 'NAT belum dipasang', 'Default route hilang', 'Kabel LAN putus', 'DHCP server mati'], b: 0,
            j: 'Ping ke alamat IP berhasil berarti route dan NAT benar. Yang gagal penerjemahan nama, yaitu DNS.' },
        { s: 'Router dapat ping 8.8.8.8 dan PC dapat ping gateway LAN, tetapi PC tidak dapat ping 8.8.8.8. Penyebab yang paling mungkin adalah…', o: ['NAT masquerade belum ada atau out-interface-nya salah', 'DNS salah', 'VLAN belum dibuat', 'Versi Winbox terlalu lama', 'Proxy belum aktif'], b: 0,
            j: 'Router sendiri sudah terhubung, PC sudah sampai router, tetapi paket PC keluar tanpa diterjemahkan.' },
        { s: 'Perintah untuk melihat koneksi yang dicatat connection tracking adalah…', o: ['/ip firewall connection print', '/ip route print', '/ip address print', '/interface print', '/ip dns cache print'], b: 0,
            j: 'Tabel connection tracking ada di IP › Firewall › Connections, atau perintah /ip firewall connection print.' },
        { s: 'Router kelompok dapat ping gateway ISP 10.10.10.1 tetapi tidak dapat ping 8.8.8.8, dan default route sudah benar. Langkah SOP yang tepat berikutnya adalah…', o: ['Mengumpulkan data uji lalu melaporkan gangguan ke ISP', 'Mereset router', 'Mengganti kabel LAN', 'Mengubah DNS di PC', 'Menghapus aturan NAT'], b: 0,
            j: 'Konfigurasi sendiri terbukti benar sampai gateway ISP, jadi gangguan ada di sisi ISP. Laporkan dengan data.' },
        { s: 'Aturan dstnat dengan dst-port=8080, to-addresses=192.168.30.100, dan to-ports=80 berarti…', o: ['Permintaan dari luar ke port 8080 router diteruskan ke server 192.168.30.100 port 80', 'Server mengakses internet melalui port 8080', 'Port 80 diblokir router', 'Klien LAN wajib memakai proxy', 'Server menjadi DHCP server'], b: 0,
            j: 'Itulah port forwarding: tujuan WAN:8080 diganti menjadi server:80.' },
        { s: 'Hairpin NAT diperlukan ketika…', o: ['Klien di LAN membuka server di LAN yang sama memakai alamat WAN router', 'Router memiliki dua ISP', 'DHCP server gagal memberi IP', 'Klien berada pada VLAN yang berbeda', 'Server memakai port 80'], b: 0,
            j: 'Paket dari LAN masuk lewat ether2 sehingga aturan dstnat (in-interface ether1) tidak cocok, dan server membalas langsung ke PC. Hairpin NAT memperbaiki keduanya.' },
        { s: 'Default route pada router kelompok 1 ditulis…', o: ['dst-address=0.0.0.0/0 gateway=10.10.10.1', 'dst-address=192.168.10.0/24 gateway=192.168.10.1', 'dst-address=10.10.10.0/24 gateway=8.8.8.8', 'dst-address=0.0.0.0/0 gateway=192.168.10.1', 'dst-address=8.8.8.8/32 gateway=10.10.10.11'], b: 0,
            j: '0.0.0.0/0 berarti semua tujuan, diserahkan ke gateway ISP 10.10.10.1.' },
        { s: 'Port berikut yang TIDAK boleh diteruskan ke internet adalah…', o: ['8291 untuk Winbox', '80 untuk web sekolah', '443 untuk HTTPS', '8080 untuk web praktik', '8081 untuk CCTV yang dibatasi src-address'], b: 0,
            j: '8291 adalah port manajemen router. Membukanya ke internet berbahaya.' }
    ];
    var BANK_IS = [
        { s: 'Rentang alamat privat kelas C diawali dengan dua oktet …', terima: ['192.168', '192.168.x.x', '192.168.0.0', '192.168.0.0/16', '192.168.*.*'], j: '192.168.0.0/16 (192.168.0.0 sampai 192.168.255.255).' },
        { s: 'Chain NAT yang dipakai untuk port forwarding adalah …', terima: ['dstnat', 'dst-nat', 'chain dstnat', 'chain=dstnat', 'dst nat'], j: 'dstnat, dengan action dst-nat.' },
        { s: 'Action srcnat yang otomatis memakai IP interface keluar adalah …', terima: ['masquerade', 'action=masquerade', 'masquarade'], j: 'masquerade, cocok untuk WAN dinamis.' },
        { s: 'Port Winbox yang tidak boleh diteruskan ke internet adalah …', terima: ['8291', 'port 8291', 'tcp 8291', 'tcp/8291'], j: '8291.' },
        { s: 'Default route (semua tujuan) ditulis dengan dst-address …', terima: ['0.0.0.0/0', '0.0.0.0 0.0.0.0', '0.0.0.0/0.0.0.0', 'dst-address=0.0.0.0/0'], j: '0.0.0.0/0.' },
        { s: 'Perintah terminal RouterOS untuk melihat tabel connection tracking adalah …', terima: ['/ip firewall connection print', 'ip firewall connection print', '/ip/firewall/connection print', '/ip/firewall/connection/print'], j: '/ip firewall connection print.' },
        { s: 'Pengaturan DNS MikroTik yang harus diaktifkan agar router menjawab DNS dari PC di LAN adalah …', terima: ['allow-remote-requests', 'allow remote requests', 'allow-remote-requests=yes', 'allow remote request', 'allow-remote-request'], j: 'allow-remote-requests=yes (Allow Remote Requests di Winbox).' }
    ];

    var utama = $('utama');
    if (jumlahLoketBeres() < DAFTAR_LOKET.length) {
        var kurang = DAFTAR_LOKET.length - jumlahLoketBeres();
        utama.innerHTML = '<section class="lembar resi"><span class="cap-pos">Tutup</span><h2>' + ikonCap('gembok', 'ikon') + ' Kuis akhir belum buka</h2>' +
            '<p>Beresin <b>' + kurang + ' loket lagi</b> dulu. Yang sudah beres: ' + jumlahLoketBeres() + ' dari 6.</p>' +
            '<div class="deret-tombol"><a class="tombol tombol-tinta" href="hal-peta.html">' + ikonCap('peta') + ' Ke peta loket</a></div></section>';
        return;
    }

    var kuisLama = catatanKuis();
    utama.innerHTML = '<section class="lembar resi" id="kuis-pembuka"><div class="resi-kop"><span class="perangko">' + ikonCap('piala') + '</span><div><span class="resi-label">Kantor pusat</span><h2>Kuis Akhir</h2></div><span class="cap-pos">ujian</span></div>' +
        '<ol><li><b>10 PG</b> (6 poin) + <b>5 isian</b> (8 poin). Maks 100.</li><li>Soal dan pilihan diacak tiap mulai.</li><li>Jawaban boleh diganti sebelum dikumpulkan. Pembahasan keluar setelahnya.</li><li>Isian nggak peduli huruf besar/kecil.</li></ol>' +
        (kuisLama ? '<p class="catatan">Skor kuis terbaik: <b>' + kuisLama.skor + '</b>.</p>' : '') +
        '<div class="deret-tombol"><button type="button" class="tombol tombol-stempel" id="tbl-mulai-kuis">' + ikonCap('lanjut') + ' Mulai kuis</button></div></section><div id="kuis-isi"></div>';

    var pg = kocok(BANK_PG).slice(0, 10), is = kocok(BANK_IS).slice(0, 5), jawab = {}, peringatan = false;

    $('tbl-mulai-kuis').addEventListener('click', function () {
        $('kuis-pembuka').hidden = true;
        var w = $('kuis-isi');
        var h = '<section class="lembar"><h2>Bagian A · Pilihan ganda</h2>';
        pg.forEach(function (s, i) {
            var urut = kocok(s.o.map(function (_, k) { return k; }));
            s.urut = urut;
            h += '<div class="soal"><p class="soal-teks" id="q' + i + '"><span class="no">' + (i + 1) + '</span>' + s.s + '</p><div class="deret-pilihan" role="radiogroup" aria-labelledby="q' + i + '">' +
                urut.map(function (k, x) { return '<button type="button" class="opsi" role="radio" aria-checked="false" data-q="' + i + '" data-k="' + k + '"><span class="huruf-pilihan" aria-hidden="true">' + 'ABCDE'[x] + '</span><span>' + s.o[k] + '</span></button>'; }).join('') + '</div></div>';
        });
        h += '</section><section class="lembar kuis-isian"><h2>Bagian B · Isian singkat</h2>';
        is.forEach(function (s, i) {
            h += '<div class="isian-item"><label for="is' + i + '"><span class="no">' + (11 + i) + '</span>' + s.s + '</label><input class="masukan" id="is' + i + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ketik jawaban"></div>';
        });
        h += '</section><div class="status-jawab" role="status"><span id="terjawab">Terjawab 0/15</span><button type="button" class="tombol tombol-stempel" id="tbl-kumpul">' + ikonCap('centang') + ' Kumpulkan</button></div><p id="pesan-kumpul" class="catatan" hidden aria-live="polite"></p>';
        w.innerHTML = h;
        w.querySelector('.soal-teks').scrollIntoView({ block: 'center' });
        w.addEventListener('click', function (e) {
            var b = e.target.closest('.opsi[data-q]'); if (!b || b.disabled) return;
            var q = b.dataset.q;
            b.parentNode.querySelectorAll('.opsi').forEach(function (x) { x.classList.remove('dipilih'); x.setAttribute('aria-checked', 'false'); });
            b.classList.add('dipilih'); b.setAttribute('aria-checked', 'true');
            jawab[q] = Number(b.dataset.k); bunyikan('klik'); hitungTerjawab();
        });
        w.addEventListener('input', hitungTerjawab);
        $('tbl-kumpul').addEventListener('click', kumpulkan);
    });

    function hitungTerjawab() {
        var n = Object.keys(jawab).length + is.filter(function (_, i) { return $('is' + i).value.trim(); }).length;
        $('terjawab').textContent = 'Terjawab ' + n + '/15';
        return n;
    }

    function kumpulkan() {
        var n = hitungTerjawab();
        if (n < 15 && !peringatan) {
            peringatan = true;
            $('pesan-kumpul').hidden = false;
            $('pesan-kumpul').textContent = 'Masih ada ' + (15 - n) + ' soal kosong. Tekan Kumpulkan sekali lagi kalau tetap mau kumpul.';
            bunyikan('salah'); return;
        }
        var bPG = 0, bIs = 0, rinci = '';
        pg.forEach(function (s, i) {
            var j = jawab[i], ok = j === s.b; if (ok) bPG++;
            rinci += '<li><b>' + (i + 1) + '.</b> ' + s.s + '<br><span class="' + (ok ? 'benar-l' : 'salah-l') + '">' + (ok ? 'Benar' : 'Salah') + '</span> · jawabanmu: ' + (j == null ? '<i>kosong</i>' : s.o[j]) +
                (ok ? '' : ' · kunci: <b>' + s.o[s.b] + '</b>') + '<br><span class="petunjuk">' + s.j + '</span></li>';
        });
        is.forEach(function (s, i) {
            var v = $('is' + i).value, ok = cekJawaban(v, s.terima); if (ok) bIs++;
            rinci += '<li><b>' + (11 + i) + '.</b> ' + s.s + '<br><span class="' + (ok ? 'benar-l' : 'salah-l') + '">' + (ok ? 'Benar' : 'Salah') + '</span> · jawabanmu: ' + (v.trim() ? '<span class="mono">' + esc(v) + '</span>' : '<i>kosong</i>') +
                (ok ? '' : ' · kunci: <b class="mono">' + esc(s.terima[0]) + '</b>') + '<br><span class="petunjuk">' + s.j + '</span></li>';
        });
        var skor = bPG * 6 + bIs * 8, lama = catatanKuis(), rekor = !lama || skor > lama.skor;
        var k = lama || { kali: 0 };
        k.kali = (k.kali || 0) + 1;
        if (rekor) { k.skor = skor; k.benarPG = bPG; k.benarIsian = bIs; k.tanggal = new Date().toISOString(); }
        simpanCatatanKuis(k);
        bunyikan(skor >= 75 ? 'menang' : 'benar');
        $('kuis-isi').innerHTML = '<section class="lembar resi" id="hasil-kuis"><span class="cap-pos">Dinilai</span><h2 tabindex="-1" id="judul-hasil-kuis">Nilai kuis</h2>' +
            '<p class="nilai-besar">' + skor + '</p><p>Pilihan ganda benar <b>' + bPG + '/10</b> · isian benar <b>' + bIs + '/5</b>. ' +
            (skor >= 75 ? 'Tuntas (KKM 75). Mantap!' : 'Belum lewat KKM 75. Baca materi lagi terus ulang kuisnya.') + '</p>' +
            (rekor ? '<p class="catatan">Rekor kuis disimpan.</p>' : '<p class="petunjuk">Rekor lama (' + lama.skor + ') tetap disimpan karena lebih tinggi.</p>') +
            '<div class="deret-tombol"><a class="tombol tombol-stempel" href="hal-hasil.html">' + ikonCap('piala') + ' Hasil &amp; sertifikat</a><button type="button" class="tombol tombol-garis" id="tbl-ulang-kuis">' + ikonCap('ulang') + ' Ulang kuis</button><a class="tombol tombol-garis" href="hal-materi.html">' + ikonCap('buku') + ' Materi</a></div></section>' +
            '<section class="lembar pembahasan"><h2>Pembahasan</h2><ol style="list-style:none;padding:0;display:grid;gap:12px">' + rinci + '</ol></section>';
        $('tbl-ulang-kuis').addEventListener('click', function () { location.reload(); });
        $('judul-hasil-kuis').focus();
        window.scrollTo(0, 0);
    }
});
