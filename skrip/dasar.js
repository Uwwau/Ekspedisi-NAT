// dasar.js - dipakai semua halaman Ekspedisi NAT
// isinya: simpanan, suara, ikon, komponen soal, seret-taruh, diorama jaringan, dan jalannya loket

var AWALAN = 'rifat_p8_';

var DAFTAR_LOKET = [
    { id: 'loket1', no: 1, file: 'hal-loket1.html', jenis: 'adaptasi', judul: 'Antar Paket Pulang', ringkas: 'Ping dengan dan tanpa NAT, pilah IP privat/publik, baca buku tamu router.' },
    { id: 'loket2', no: 2, file: 'hal-loket2.html', jenis: 'adaptasi', judul: 'Buka Pintu Server', ringkas: 'Tulis aturan dstnat di Winbox, tebak hasil uji akses, isian singkat, pilah port aman.' },
    { id: 'loket3', no: 3, file: 'hal-loket3.html', jenis: 'adaptasi', judul: 'Gateway Sekolah', ringkas: 'Pasang WAN, route, DNS, DHCP, NAT, uji dari dekat ke jauh, lalu kasus internet mati.' },
    { id: 'loket4', no: 4, file: 'hal-loket4.html', jenis: 'baru', judul: 'Loket NAT', ringkas: 'Jadi petugas loket: cap alamat surat keluar, antar surat balasan pakai buku tamu.' },
    { id: 'loket5', no: 5, file: 'hal-loket5.html', jenis: 'baru', judul: 'Pintu CCTV', ringkas: 'Port forwarding supaya CCTV sekolah bisa dipantau dari luar, lalu kunci aksesnya.' },
    { id: 'loket6', no: 6, file: 'hal-loket6.html', jenis: 'baru', judul: 'Lacak Paket Bolak-balik', ringkas: 'Lacak label paket di kabel LAN dan WAN waktu pergi dan pulang.' }
];

// ===== simpanan: tiap item punya kunci sendiri (rifat_p8_nama, rifat_p8_suara, rifat_p8_loket1, ...) =====
var simpananCadangan = {};   // kalau localStorage diblok, setidaknya jalan selama halaman terbuka

function bacaSimpanan(kunci) {
    try {
        var v = window.localStorage.getItem(AWALAN + kunci);
        if (v !== null) return v;
    } catch (e) { }
    return simpananCadangan.hasOwnProperty(kunci) ? simpananCadangan[kunci] : null;
}

function tulisSimpanan(kunci, nilai) {
    simpananCadangan[kunci] = String(nilai);
    try { window.localStorage.setItem(AWALAN + kunci, String(nilai)); } catch (e) { }
}

function buangSimpanan(kunci) {
    delete simpananCadangan[kunci];
    try { window.localStorage.removeItem(AWALAN + kunci); } catch (e) { }
}

function bacaJson(kunci) {
    var v = bacaSimpanan(kunci);
    if (!v) return null;
    try { return JSON.parse(v); } catch (e) { return null; }
}

function namaPemain() { return bacaSimpanan('nama') || ''; }
function simpanNama(n) { tulisSimpanan('nama', n); }
function suaraNyala() { return bacaSimpanan('suara') !== '0'; }
function aturSuara(nyala) { tulisSimpanan('suara', nyala ? '1' : '0'); }
function gerakDiminta() { return bacaSimpanan('gerak') === '1'; }
function aturGerak(kurangi) { tulisSimpanan('gerak', kurangi ? '1' : '0'); }
function catatanLoket(id) { return bacaJson(id); }
function catatanKuis() { return bacaJson('kuis'); }

function simpanCatatanLoket(id, data) {
    tulisSimpanan(id, JSON.stringify(data));
    tulisSimpanan('bintang', totalBintang());
}

function simpanCatatanKuis(data) { tulisSimpanan('kuis', JSON.stringify(data)); }

function hapusProgres() {
    DAFTAR_LOKET.forEach(function (l) { buangSimpanan(l.id); });
    buangSimpanan('kuis');
    buangSimpanan('bintang');
}

function loketBeres(id) { var c = catatanLoket(id); return !!(c && c.selesai); }
function loketTerbuka(idx) { return idx === 0 || loketBeres(DAFTAR_LOKET[idx - 1].id); }
function jumlahLoketBeres() { return DAFTAR_LOKET.filter(function (l) { return loketBeres(l.id); }).length; }

function totalBintang() {
    var t = 0;
    DAFTAR_LOKET.forEach(function (l) { var c = catatanLoket(l.id); if (c) t += c.bintang || 0; });
    return t;
}

function totalSkor() {
    var t = 0, k = catatanKuis();
    DAFTAR_LOKET.forEach(function (l) { var c = catatanLoket(l.id); if (c) t += c.skor || 0; });
    return t + (k ? k.skor : 0);
}

// ===== alat kecil =====
function ambil(id) { return document.getElementById(id); }

function amankan(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

function kocok(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
}

function tunggu(ms) {
    return new Promise(function (r) { setTimeout(r, gerakDikurangi() ? Math.min(ms, 60) : ms); });
}

function formatJam(detik) {
    var m = Math.floor(detik / 60), s = detik % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function bikin(tag, kelas, html) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (html != null) e.innerHTML = html;
    return e;
}

// jawaban isian dibikin seragam dulu: huruf kecil, spasi rapi, tanpa titik di belakang
function rapikanJawaban(s) {
    return String(s || '').toLowerCase()
        .replace(/[‐-―−]/g, '-')
        .replace(/\s+/g, ' ')
        .replace(/\s*([=,:])\s*/g, '$1')
        .replace(/^[\s"'`]+|[\s"'`.;]+$/g, '')
        .trim();
}

function cekJawaban(jawab, terima) {
    var j = rapikanJawaban(jawab), jr = j.replace(/ /g, '');
    if (!j) return false;
    return terima.some(function (t) {
        var n = rapikanJawaban(t);
        return n === j || n.replace(/ /g, '') === jr;
    });
}

// ===== gerak =====
function gerakDikurangi() {
    var mq = false;
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    return mq || gerakDiminta();
}

// fn dipanggil tiap frame dengan t 0..1 (sudah diperhalus)
function gerakkan(ms, fn) {
    return new Promise(function (selesai) {
        if (gerakDikurangi() || ms <= 0) { fn(1); setTimeout(selesai, 30); return; }
        var mulai = null;
        function langkah(w) {
            if (mulai === null) mulai = w;
            var t = Math.min(1, (w - mulai) / ms);
            fn(t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t);
            if (t < 1) requestAnimationFrame(langkah); else selesai();
        }
        requestAnimationFrame(langkah);
    });
}

// ===== suara pakai Web Audio, tanpa file =====
var mesinSuara = null;

function nada(f, mulai, lama, tipe, vol) {
    var o = mesinSuara.createOscillator(), g = mesinSuara.createGain(), t = mesinSuara.currentTime + mulai;
    o.type = tipe || 'sine';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g); g.connect(mesinSuara.destination);
    o.start(t); o.stop(t + lama + 0.02);
}

// bunyi "tok" stempel: desis pendek + dengung rendah
function bunyiTok(mulai, keras) {
    var t = mesinSuara.currentTime + mulai, n = Math.floor(mesinSuara.sampleRate * 0.05);
    var buf = mesinSuara.createBuffer(1, n, mesinSuara.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    var src = mesinSuara.createBufferSource(), saring = mesinSuara.createBiquadFilter(), g = mesinSuara.createGain();
    src.buffer = buf;
    saring.type = 'lowpass'; saring.frequency.value = 1400;
    g.gain.value = keras || 0.5;
    src.connect(saring); saring.connect(g); g.connect(mesinSuara.destination);
    src.start(t);
    var o = mesinSuara.createOscillator(), g2 = mesinSuara.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.1);
    g2.gain.setValueAtTime(0.35 * (keras || 0.5) * 2, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g2); g2.connect(mesinSuara.destination); o.start(t); o.stop(t + 0.14);
}

function bunyikan(jenis) {
    if (!suaraNyala()) return;
    try {
        mesinSuara = mesinSuara || new (window.AudioContext || window.webkitAudioContext)();
        if (mesinSuara.state === 'suspended') mesinSuara.resume();
        if (jenis === 'klik') bunyiTok(0, 0.18);
        else if (jenis === 'taruh') bunyiTok(0, 0.3);
        else if (jenis === 'cap') bunyiTok(0, 0.6);
        else if (jenis === 'benar') { nada(587, 0, 0.12, 'triangle', 0.16); nada(880, 0.09, 0.2, 'triangle', 0.16); }
        else if (jenis === 'salah') { nada(200, 0, 0.2, 'sawtooth', 0.06); nada(150, 0.12, 0.22, 'sawtooth', 0.06); }
        else if (jenis === 'menang') {
            bunyiTok(0, 0.5); bunyiTok(0.18, 0.5);
            [523, 659, 784].forEach(function (f, i) { nada(f, 0.36 + i * 0.12, 0.3, 'triangle', 0.15); });
        }
    } catch (e) { /* browser lama tanpa Web Audio, ya sudah diam */ }
}

// ===== ikon gaya stempel: isi solid, dua warna (warna utama + merah cap / kertas) =====
var IKON = {
    rumah: '<path d="M12 2.5 1.5 11H4.5v10h15V11h3z"/><rect class="aksen" x="10" y="14" width="4" height="7"/>',
    kembali: '<path d="M14 3.5 4.5 12l9.5 8.5V15h6V9h-6z"/>',
    lanjut: '<path d="M10 3.5 19.5 12 10 20.5V15H4V9h6z"/>',
    peta: '<path d="M2 5l6-2.5 8 3 6-2.5v15.5l-6 2.5-8-3-6 2.5z"/><path class="aksen" d="M8 2.5v15.5l8 3V5.5z"/>',
    suara: '<path d="M2.5 9h4.5L13 3.5v17L7 15H2.5z"/><path class="aksen" d="M15.2 8.3c2.4 1.5 2.4 5.9 0 7.4l1.2 1.6c3.6-2.4 3.6-8.2 0-10.6z"/>',
    bisu: '<path d="M2.5 9h4.5L13 3.5v17L7 15H2.5z"/><path class="aksen" d="M15 9.6l1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z"/>',
    bintang: '<path d="M12 1.8l3 6.4 7 .9-5.1 4.8 1.3 6.9L12 17.4l-6.2 3.4 1.3-6.9L2 9.1l7-.9z"/>',
    gembok: '<path d="M7 10V7a5 5 0 0 1 10 0v3h-2.6V7a2.4 2.4 0 0 0-4.8 0v3z"/><rect x="4" y="10" width="16" height="11.5" rx="1"/><rect class="aksen" x="10.8" y="13" width="2.4" height="5.5"/>',
    tanya: '<circle cx="12" cy="12" r="10.5"/><path class="terang" d="M9 9.3A3 3 0 1 1 13.2 12c-.8.4-1 .8-1 1.6v.6h-2.4v-.8c0-1.4.6-2.2 1.8-2.8.6-.3.8-.6.8-1.1a.9.9 0 0 0-1.8 0z"/><circle class="terang" cx="11" cy="17.2" r="1.5"/>',
    buku: '<path d="M2 3.5h7.5A2.5 2.5 0 0 1 12 6v15a2.5 2.5 0 0 0-2.5-2.5H2z"/><path class="aksen" d="M22 3.5h-7.5A2.5 2.5 0 0 0 12 6v15a2.5 2.5 0 0 1 2.5-2.5H22z"/>',
    gerigi: '<g><rect x="10.3" y="1" width="3.4" height="5"/><rect x="10.3" y="18" width="3.4" height="5"/><rect x="1" y="10.3" width="5" height="3.4"/><rect x="18" y="10.3" width="5" height="3.4"/><rect x="10.3" y="1" width="3.4" height="5" transform="rotate(45 12 12)"/><rect x="10.3" y="18" width="3.4" height="5" transform="rotate(45 12 12)"/><rect x="1" y="10.3" width="5" height="3.4" transform="rotate(45 12 12)"/><rect x="18" y="10.3" width="5" height="3.4" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="7.5"/></g><circle class="aksen" cx="12" cy="12" r="3.2"/>',
    info: '<circle cx="12" cy="12" r="10.5"/><rect class="terang" x="10.6" y="10" width="2.8" height="8"/><circle class="terang" cx="12" cy="6.8" r="1.7"/>',
    ulang: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5h-3a5.5 5.5 0 1 1-5.5-5.5V10l5.5-5L12 0z"/>',
    cetak: '<rect x="6" y="2" width="12" height="6"/><rect x="2" y="8" width="20" height="9.5" rx="1"/><rect class="aksen" x="6" y="13" width="12" height="9"/>',
    centang: '<circle cx="12" cy="12" r="10.5"/><path class="terang" d="M6.6 12.4l1.9-1.9 2.4 2.4 4.8-4.8 1.9 1.9-6.7 6.7z"/>',
    silang: '<circle cx="12" cy="12" r="10.5"/><path class="terang" d="M7.8 9.7l1.9-1.9 2.3 2.3 2.3-2.3 1.9 1.9-2.3 2.3 2.3 2.3-1.9 1.9-2.3-2.3-2.3 2.3-1.9-1.9 2.3-2.3z"/>',
    lampu: '<path d="M12 1.5a7.2 7.2 0 0 0-4.2 13V17h8.4v-2.5A7.2 7.2 0 0 0 12 1.5z"/><rect class="aksen" x="7.8" y="18.2" width="8.4" height="4"/>',
    jam: '<circle cx="12" cy="12" r="10.5"/><path class="terang" d="M10.8 5.5h2.4v5.8l4 2.3-1.2 2.1-5.2-3z"/>',
    amplop: '<rect x="1.5" y="4.5" width="21" height="15" rx="1"/><path class="terang" d="M1.5 6l10.5 7.4L22.5 6v2.6L12 16 1.5 8.6z"/><rect class="aksen" x="16.5" y="6.8" width="4.2" height="4.6"/>',
    piala: '<path d="M6.5 2.5h11v5.5a5.5 5.5 0 0 1-11 0z"/><path d="M3 3.5h3.5v2H5a2.5 2.5 0 0 0 2 3V11a4.5 4.5 0 0 1-4-4.5zM21 3.5h-3.5v2H19a2.5 2.5 0 0 1-2 3V11a4.5 4.5 0 0 0 4-4.5z"/><rect x="10.8" y="13" width="2.4" height="4.5"/><rect class="aksen" x="6.5" y="17.5" width="11" height="4.5"/>',
    stempel: '<rect x="9.8" y="4" width="4.4" height="8"/><ellipse cx="12" cy="4" rx="4.2" ry="2.6"/><rect x="4.5" y="11.5" width="15" height="5" rx="1"/><rect class="aksen" x="2.5" y="18.5" width="19" height="3.5"/>',
    papan: '<rect x="3.5" y="3" width="17" height="19.5" rx="1"/><rect class="aksen" x="8" y="1" width="8" height="4.4"/><rect class="terang" x="7" y="9" width="10" height="2.2"/><rect class="terang" x="7" y="13" width="10" height="2.2"/><rect class="terang" x="7" y="17" width="6" height="2.2"/>'
};

function ikonCap(nama, kelas) {
    return '<svg class="ikon-cap' + (kelas ? ' ' + kelas : '') + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' + (IKON[nama] || IKON.info) + '</svg>';
}

// bintang 0-3 bentuk perangko kecil
function gambarBintang(n, kelas) {
    var s = '';
    for (var i = 0; i < 3; i++) {
        s += '<svg class="' + (i < n ? 'nyala' : 'redup') + '" viewBox="0 0 24 24" aria-hidden="true">' +
            '<path d="M12 1.8l3 6.4 7 .9-5.1 4.8 1.3 6.9L12 17.4l-6.2 3.4 1.3-6.9L2 9.1l7-.9z" fill="' + (i < n ? '#c98a12' : '#d9ccb0') + '"/>' +
            (i < n ? '<path d="M12 6.5l1.5 3.2 3.4.4-2.5 2.4.6 3.4-3-1.7-3 1.7.6-3.4-2.5-2.4 3.4-.4z" fill="#f3c34f"/>' : '') + '</svg>';
    }
    return '<span class="' + (kelas || 'bintang-kecil') + '" role="img" aria-label="' + n + ' dari 3 bintang">' + s + '</span>';
}

// ===== pembaca layar =====
function bacakan(teks) {
    var l = ambil('suara-layar');
    if (!l) {
        l = bikin('div', 'sr-only');
        l.id = 'suara-layar';
        l.setAttribute('aria-live', 'polite');
        document.body.appendChild(l);
    }
    l.textContent = '';
    setTimeout(function () { l.textContent = String(teks).replace(/<[^>]+>/g, ''); }, 40);
}

// ===== tanggapan benar/salah =====
function kasihTanggapan(wadah, jenis, html) {
    var ik = jenis === 'benar' ? 'centang' : jenis === 'salah' ? 'silang' : 'info';
    wadah.innerHTML = '<div class="tanggapan-isi tanggapan-' + jenis + '">' + ikonCap(ik) + '<div>' + html + '</div></div>';
}

function daftarTanggapan(ul, baris) {
    ul.innerHTML = baris.map(function (b) {
        var ik = b[0] === 'ok' ? 'centang' : b[0] === 'err' ? 'silang' : 'info';
        return '<li class="' + b[0] + '">' + ikonCap(ik) + '<span>' + b[1] + '</span></li>';
    }).join('');
}

// ===== pilihan ganda: langsung dinilai, kalau salah boleh coba lagi =====
// soal = { s, o:[opsi], b: indeks benar, j: penjelasan, h: petunjuk kalau salah, ho: {indeks: petunjuk khusus}, acak }
function tanyaPilihan(wadah, soal, api, selesai, nomor) {
    var blok = bikin('div', 'soal');
    var idx = soal.o.map(function (_, i) { return i; });
    var urut = soal.acak === false ? idx : kocok(idx);
    blok.innerHTML = '<p class="soal-teks">' + (nomor ? '<span class="no">' + nomor + '</span>' : '') + soal.s + '</p>' +
        '<div class="deret-pilihan" role="group" aria-label="Pilihan jawaban"></div><div class="tanggapan" aria-live="polite"></div>';
    var grup = blok.querySelector('.deret-pilihan'), tanggapan = blok.querySelector('.tanggapan');
    urut.forEach(function (i, k) {
        var b = bikin('button', 'opsi', '<span class="huruf-pilihan" aria-hidden="true">' + 'ABCDEF'[k] + '</span><span>' + soal.o[i] + '</span>');
        b.type = 'button';
        b.dataset.i = i;
        b.dataset.benar = i === soal.b ? '1' : '0';
        b.addEventListener('click', function () {
            if (i === soal.b) {
                b.classList.add('benar');
                grup.querySelectorAll('.opsi').forEach(function (x) { x.disabled = true; });
                kasihTanggapan(tanggapan, 'benar', '<strong>Benar!</strong> ' + (soal.j || ''));
                bunyikan('benar');
                if (selesai) selesai();
            } else {
                b.classList.add('salah');
                b.disabled = true;
                var khusus = soal.ho && soal.ho[i];
                kasihTanggapan(tanggapan, 'salah', '<strong>Belum tepat.</strong> ' + (khusus || soal.h || 'Baca lagi soalnya, lalu coba pilihan lain.'));
                bunyikan('salah');
                blok.classList.remove('goyang'); void blok.offsetWidth; blok.classList.add('goyang');
                if (api) api.salah();
            }
        });
        grup.appendChild(b);
    });
    wadah.appendChild(blok);
    return blok;
}

// beberapa soal PG berurutan, soal berikutnya baru muncul kalau yang sebelumnya sudah benar
function deretPilihan(wadah, daftar, api, selesai) {
    var i = 0;
    function berikut() {
        if (i >= daftar.length) { if (selesai) selesai(); return; }
        var no = i + 1;
        var blok = tanyaPilihan(wadah, daftar[i], api, function () { i++; setTimeout(berikut, 350); }, no);
        if (no > 1) {
            var h = blok.querySelector('.soal-teks');
            h.tabIndex = -1;
            h.focus({ preventScroll: true });
            blok.scrollIntoView({ behavior: gerakDikurangi() ? 'auto' : 'smooth', block: 'nearest' });
        }
    }
    berikut();
}

// ===== isian singkat =====
// daftar = [{ s: pertanyaan, terima: [jawaban yang diterima], j, h, ph }]
function isianSingkat(wadah, daftar, api, selesai, kunci) {
    kunci = kunci || 'isi';
    var form = bikin('div', 'isian-grup');
    daftar.forEach(function (it, i) {
        var id = kunci + '-' + i;
        var d = bikin('div', 'isian-item');
        d.innerHTML = '<label for="' + id + '"><span class="no">' + (i + 1) + '</span>' + it.s + '</label>' +
            '<div class="isian-baris"><input class="masukan" id="' + id + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + amankan(it.ph || 'ketik jawaban') + '"><span class="tanda" aria-hidden="true"></span></div>';
        form.appendChild(d);
    });
    var aksi = bikin('div', 'deret-tombol', '<button type="button" class="tombol tombol-lolos">' + ikonCap('centang') + ' Periksa</button>');
    var ul = bikin('ul', 'daftar-tanggapan');
    ul.setAttribute('aria-live', 'polite');
    wadah.appendChild(form); wadah.appendChild(aksi); wadah.appendChild(ul);
    var tombol = aksi.querySelector('button'), beres = daftar.map(function () { return false; });

    function periksa() {
        var baris = [], nSalah = 0;
        daftar.forEach(function (it, i) {
            var inp = ambil(kunci + '-' + i), tanda = inp.nextElementSibling;
            if (beres[i]) return;
            if (!inp.value.trim()) { baris.push(['inf', 'Nomor ' + (i + 1) + ' masih kosong.']); return; }
            if (cekJawaban(inp.value, it.terima)) {
                beres[i] = true;
                inp.readOnly = true;
                inp.classList.remove('salah'); inp.classList.add('benar');
                tanda.innerHTML = ikonCap('centang'); tanda.style.color = 'var(--hijau)';
                baris.push(['ok', 'Nomor ' + (i + 1) + ' benar. ' + (it.j || '')]);
            } else {
                nSalah++;
                inp.classList.add('salah');
                tanda.innerHTML = ikonCap('silang'); tanda.style.color = 'var(--merah)';
                baris.push(['err', 'Nomor ' + (i + 1) + ' belum tepat. ' + (it.h || 'Cek lagi ejaannya.')]);
            }
        });
        daftarTanggapan(ul, baris);
        if (nSalah) { bunyikan('salah'); if (api) api.salah(nSalah); }
        if (beres.every(Boolean)) { tombol.disabled = true; bunyikan('benar'); if (selesai) selesai(); }
        else if (!nSalah && baris.length) bunyikan('benar');
    }
    tombol.addEventListener('click', periksa);
    form.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); periksa(); }
    });
}

// ===== seret-taruh =====
// bisa tiga cara: seret mouse/jari, ketuk kartu lalu ketuk rak, atau keyboard (Enter pilih, Tab ke rak, Enter taruh, Esc batal)
function pasangSeret(akar, o) {
    var terpilih = null, seret = null, abaikanKlik = false;
    akar.classList.add('seret-area');

    function pilih(k) {
        if (terpilih) { terpilih.classList.remove('terpilih'); terpilih.setAttribute('aria-pressed', 'false'); }
        terpilih = k;
        if (k) {
            k.classList.add('terpilih');
            k.setAttribute('aria-pressed', 'true');
            akar.classList.add('ada-terpilih');
            bacakan('Kartu ' + k.textContent + ' dipilih. Sekarang pilih rak tujuan.');
        } else akar.classList.remove('ada-terpilih');
    }
    function targetDi(x, y) {
        var el = document.elementFromPoint(x, y);
        var t = el && el.closest(o.target);
        return t && akar.contains(t) ? t : null;
    }
    function sorot(t) {
        akar.querySelectorAll('.disorot').forEach(function (x) { if (x !== t) x.classList.remove('disorot'); });
        if (t) t.classList.add('disorot');
    }
    function bersihkan() {
        if (seret && seret.hantu) seret.hantu.remove();
        if (seret && seret.k) seret.k.classList.remove('diangkat');
        sorot(null);
        seret = null;
    }

    akar.addEventListener('pointerdown', function (e) {
        var k = e.target.closest(o.item);
        if (!k || k.disabled || !akar.contains(k) || (e.button && e.button !== 0)) return;
        var r = k.getBoundingClientRect();
        seret = { k: k, x: e.clientX, y: e.clientY, id: e.pointerId, jalan: false, dx: e.clientX - r.left, dy: e.clientY - r.top };
    });
    document.addEventListener('pointermove', function (e) {
        if (!seret || e.pointerId !== seret.id) return;
        if (!seret.jalan) {
            if (Math.abs(e.clientX - seret.x) + Math.abs(e.clientY - seret.y) < 7) return;
            seret.jalan = true;
            pilih(null);
            var h = seret.k.cloneNode(true);
            h.classList.add('hantu');
            h.removeAttribute('id');
            h.setAttribute('aria-hidden', 'true');
            h.style.width = seret.k.offsetWidth + 'px';
            document.body.appendChild(h);
            seret.hantu = h;
            seret.k.classList.add('diangkat');
        }
        e.preventDefault();
        seret.hantu.style.left = (e.clientX - seret.dx) + 'px';
        seret.hantu.style.top = (e.clientY - seret.dy) + 'px';
        sorot(targetDi(e.clientX, e.clientY));
    }, { passive: false });
    document.addEventListener('pointerup', function (e) {
        if (!seret || e.pointerId !== seret.id) return;
        if (seret.jalan) {
            var t = targetDi(e.clientX, e.clientY), k = seret.k;
            abaikanKlik = true;
            setTimeout(function () { abaikanKlik = false; }, 0);
            bersihkan();
            if (t) o.taruh(k, t);
        } else seret = null;
    });
    document.addEventListener('pointercancel', function () { bersihkan(); });
    akar.addEventListener('click', function (e) {
        if (abaikanKlik) { abaikanKlik = false; return; }
        var k = e.target.closest(o.item);
        if (k && akar.contains(k)) {
            if (k.disabled) return;
            bunyikan('klik');
            pilih(terpilih === k ? null : k);
            return;
        }
        var t = e.target.closest(o.target);
        if (t && terpilih && akar.contains(t)) { var x = terpilih; pilih(null); o.taruh(x, t); }
    });
    akar.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && terpilih) { pilih(null); bacakan('Pilihan dibatalkan.'); }
    });
    return { batal: function () { pilih(null); } };
}

// pilah kartu ke rak lalu tekan Periksa. yang salah balik ke gudang
function pilahKartu(wadah, cfg, api, selesai) {
    var akar = bikin('div', 'sortir');
    akar.innerHTML = '<p class="sr-only">Pakai keyboard: Tab ke kartu, Enter untuk memilih, lalu Tab ke tombol rak tujuan dan tekan Enter.</p>' +
        '<div class="rak gudang" data-bin="gudang"><div class="rak-kepala"><button type="button" class="rak-tombol">Gudang: kartu belum dipilah <small>seret ke rak di bawah, atau ketuk kartu lalu ketuk raknya</small></button></div><div class="rak-isi"></div></div>' +
        '<div class="deret-rak">' + cfg.bin.map(function (b) {
            return '<div class="rak ' + (b.kelas || '') + '" data-bin="' + b.id + '"><div class="rak-kepala"><button type="button" class="rak-tombol">' + b.t + (b.k ? ' <small>' + b.k + '</small>' : '') + '</button></div><div class="rak-isi"></div></div>';
        }).join('') + '</div>';
    var gudang = akar.querySelector('.gudang .rak-isi');
    kocok(cfg.item).forEach(function (it) {
        var k = bikin('button', 'paket-seret', amankan(it.t) + (it.k ? '<small>' + it.k + '</small>' : ''));
        k.type = 'button';
        k.dataset.id = it.id;
        k.setAttribute('aria-pressed', 'false');
        gudang.appendChild(k);
    });
    var aksi = bikin('div', 'deret-tombol', '<button type="button" class="tombol tombol-lolos" disabled>' + ikonCap('centang') + ' Periksa</button><span class="petunjuk sisa"></span>');
    var ul = bikin('ul', 'daftar-tanggapan');
    ul.setAttribute('aria-live', 'polite');
    wadah.appendChild(akar); wadah.appendChild(aksi); wadah.appendChild(ul);
    var tombol = aksi.querySelector('button'), sisa = aksi.querySelector('.sisa');

    function segarkan() {
        var n = gudang.children.length;
        tombol.disabled = n > 0 || !akar.querySelector('.paket-seret:not(.benar)');
        sisa.textContent = n > 0 ? n + ' kartu lagi belum dipilah.' : '';
    }
    pasangSeret(akar, {
        item: '.paket-seret', target: '.rak',
        taruh: function (k, rak) {
            rak.querySelector('.rak-isi').appendChild(k);
            k.classList.remove('salah-tadi');
            bunyikan('taruh');
            var judul = rak.querySelector('.rak-tombol').firstChild.textContent.trim();
            bacakan(k.firstChild.textContent + ' ditaruh di ' + judul + '.');
            segarkan();
        }
    });
    tombol.addEventListener('click', function () {
        var baris = [], nSalah = 0;
        akar.querySelectorAll('.deret-rak .paket-seret:not(.benar)').forEach(function (k) {
            var it = cfg.item.filter(function (x) { return x.id === k.dataset.id; })[0];
            var bin = k.closest('.rak').dataset.bin;
            if (bin === cfg.benar(it)) {
                k.classList.add('benar');
                k.disabled = true;
                k.setAttribute('aria-pressed', 'false');
                baris.push(['ok', '<b>' + amankan(it.t) + '</b>: ' + cfg.jelas(it)]);
            } else {
                nSalah++;
                k.classList.add('salah-tadi');
                gudang.appendChild(k);
                baris.push(['err', '<b>' + amankan(it.t) + '</b> belum tepat. ' + (cfg.petunjuk || 'Coba pilah lagi.')]);
            }
        });
        // yang salah ditaruh paling atas biar langsung kebaca
        baris.sort(function (a, b) { return a[0] === b[0] ? 0 : a[0] === 'err' ? -1 : 1; });
        daftarTanggapan(ul, baris);
        if (nSalah) {
            bunyikan('salah');
            if (api) api.salah(nSalah);
            akar.classList.remove('goyang'); void akar.offsetWidth; akar.classList.add('goyang');
        }
        segarkan();
        if (!akar.querySelector('.paket-seret:not(.benar)')) { bunyikan('benar'); tombol.disabled = true; if (selesai) selesai(); }
    });
    segarkan();
}

// ===== diorama jaringan (SVG): perangkat bisa diklik, amplop jalan di kabel =====
function gambarPerangkat(jenis) {
    var B = 'class="badan" stroke="#2b2a33" stroke-width="2.5" stroke-linejoin="round"';
    var F = 'font-family="Rockwell, Georgia, serif"';
    switch (jenis) {
        case 'pc': return '<rect ' + B + ' x="-26" y="-26" width="52" height="36" rx="2" fill="#fbf6e9"/><rect x="-20" y="-20" width="40" height="24" fill="#c9d8cf"/><path d="M-8 10h16l4 10h-24z" fill="#2b2a33"/>';
        case 'laptop': return '<rect ' + B + ' x="-24" y="-24" width="48" height="32" rx="2" fill="#fbf6e9"/><rect x="-18" y="-19" width="36" height="22" fill="#e3d3a8"/><path d="M-32 10h64l-6 10h-52z" fill="#2b2a33"/>';
        case 'router': return '<path d="M-20 -14v-16M20 -14v-16" stroke="#2b2a33" stroke-width="3"/><rect ' + B + ' x="-36" y="-16" width="72" height="34" rx="2" fill="#a83a2e"/><text x="0" y="6" font-size="14" font-weight="700" fill="#fbf6e9" text-anchor="middle" ' + F + '>NAT</text><circle class="led" cx="-24" cy="10" r="3" fill="#f0c75e"/><circle class="led l2" cx="24" cy="10" r="3" fill="#f0c75e"/>';
        case 'isp': return '<path d="M0 -16v-16" stroke="#2b2a33" stroke-width="3"/><rect ' + B + ' x="-36" y="-16" width="72" height="34" rx="2" fill="#2f5d50"/><text x="0" y="6" font-size="13" font-weight="700" fill="#fbf6e9" text-anchor="middle" ' + F + '>ISP</text><circle class="led l3" cx="-24" cy="10" r="3" fill="#b8e0a8"/>';
        case 'switch': return '<rect ' + B + ' x="-34" y="-12" width="68" height="24" rx="2" fill="#4a4652"/><g fill="#b8e0a8"><circle class="led" cx="-22" cy="0" r="3"/><circle class="led l2" cx="-11" cy="0" r="3"/><circle class="led l3" cx="0" cy="0" r="3"/><circle class="led" cx="11" cy="0" r="3"/><circle class="led l2" cx="22" cy="0" r="3"/></g>';
        case 'server': return '<rect ' + B + ' x="-20" y="-30" width="40" height="56" rx="2" fill="#fbf6e9"/><path d="M-12 -18h24M-12 -8h24M-12 2h24" stroke="#4a4652" stroke-width="3"/><circle class="led" cx="10" cy="16" r="3" fill="#2f6b3a"/>';
        case 'kamera': return '<rect ' + B + ' x="-28" y="-18" width="44" height="22" rx="2" fill="#fbf6e9" transform="rotate(12)"/><circle cx="-12" cy="-6" r="6" fill="#2b2a33" transform="rotate(12)"/><path d="M14 4l10 18h-20" stroke="#2b2a33" stroke-width="3" fill="none"/><circle class="rec led" cx="8" cy="-10" r="3" fill="#a83a2e"/>';
        case 'awan': return '<path ' + B + ' fill="#dfe8df" d="M-38 14a14 14 0 0 1 2-28 20 20 0 0 1 38-6 16 16 0 0 1 30 10 12 12 0 0 1 2 24z"/><circle cx="-6" cy="0" r="10" fill="#2f5d50"/><path d="M-16 0h20M-6 -10c-5 6-5 14 0 20M-6 -10c5 6 5 14 0 20" stroke="#dfe8df" stroke-width="1.6" fill="none"/>';
        case 'pos': return '<path ' + B + ' fill="#f3e3b5" stroke-dasharray="4 3" d="M-16 -16h32v32h-32z"/><circle cx="-2" cy="-2" r="6" fill="none" stroke="#2b2a33" stroke-width="2.5"/><path d="M3 3l6 6" stroke="#a83a2e" stroke-width="3.5"/>';
        case 'orang': return '<circle ' + B + ' cx="0" cy="-18" r="10" fill="#fbf6e9"/><path ' + B + ' d="M-18 18c0-14 8-22 18-22s18 8 18 22z" fill="#4a4652"/>';
        default: return '<circle ' + B + ' r="20" fill="#fbf6e9"/>';
    }
}

// cfg: lebar, tinggi, simpul [{id,x,y,jenis,label,sub}], kabel [[a,b,label]], hp {lebar,tinggi,pos}, klik(id)
function bikinDiorama(wadah, cfg) {
    var pakaiHp = cfg.hp && wadah.clientWidth > 0 && wadah.clientWidth < 560;
    var W = pakaiHp ? cfg.hp.lebar : cfg.lebar, H = pakaiHp ? cfg.hp.tinggi : cfg.tinggi;
    var pos = {};
    cfg.simpul.forEach(function (s) {
        pos[s.id] = pakaiHp && cfg.hp.pos[s.id] ? { x: cfg.hp.pos[s.id][0], y: cfg.hp.pos[s.id][1] } : { x: s.x, y: s.y };
    });
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + amankan(cfg.alt || 'Animasi jaringan') + '">';
    (cfg.kabel || []).forEach(function (k) {
        var a = pos[k[0]], b = pos[k[1]];
        svg += '<line class="kabel" data-kabel="' + k[0] + '|' + k[1] + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
        // label kabel cuma di layar lebar, di HP bikin tumpuk
        if (k[2] && !pakaiHp) svg += '<text class="simpul-sub" x="' + ((a.x + b.x) / 2) + '" y="' + ((a.y + b.y) / 2 - 10) + '">' + amankan(k[2]) + '</text>';
    });
    cfg.simpul.forEach(function (s) {
        var p = pos[s.id], klik = !!cfg.klik && s.klik !== false;
        svg += '<g class="simpul' + (klik ? ' bisa-klik' : '') + '" data-id="' + s.id + '" transform="translate(' + p.x + ' ' + p.y + ')"' +
            (klik ? ' tabindex="0" role="button" aria-label="' + amankan(s.label + (s.sub ? ' ' + s.sub : '') + ', klik untuk melihat isinya') + '"' : '') + '>' +
            '<rect class="simpul-bingkai" x="-44" y="-40" width="88" height="80"/><g class="gbr">' + gambarPerangkat(s.jenis) + '</g>' +
            '<text class="simpul-label" y="42">' + amankan(s.label) + '</text>' + (s.sub ? '<text class="simpul-sub" y="59">' + amankan(s.sub) + '</text>' : '') + '</g>';
    });
    svg += '<g class="lapisan-efek"></g><g class="paket" hidden><g class="paket-isi"><rect class="paket-badan" x="-17" y="-12" width="34" height="24"/><path d="M-17 -12l17 13 17-13" fill="none" stroke="#2b2a33" stroke-width="2"/><rect x="7" y="-9" width="7" height="8" fill="#a83a2e"/></g><text class="paket-label" y="-20"></text></g></svg>';
    wadah.innerHTML = svg;

    var akar = wadah.querySelector('svg'), paket = akar.querySelector('.paket'), efek = akar.querySelector('.lapisan-efek');
    var posPaket = { x: 0, y: 0 };
    function taruhPaket(x, y) {
        posPaket = { x: x, y: y };
        paket.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    }
    function simpul(id) { return akar.querySelector('.simpul[data-id="' + id + '"]'); }
    function denyut(id) {
        var g = simpul(id);
        if (!g) return;
        var gb = g.querySelector('.gbr');
        gb.style.transformBox = 'fill-box';
        gb.style.transformOrigin = 'center';
        gb.classList.remove('denyut'); void gb.getBoundingClientRect(); gb.classList.add('denyut');
        bunyikan('klik');
    }
    if (cfg.klik) {
        akar.addEventListener('click', function (e) {
            var g = e.target.closest('.simpul.bisa-klik');
            if (g) { denyut(g.dataset.id); cfg.klik(g.dataset.id); return; }
            if (e.target.closest('.paket')) cfg.klik('paket');
        });
        akar.addEventListener('keydown', function (e) {
            var g = e.target.closest('.simpul.bisa-klik');
            if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); denyut(g.dataset.id); cfg.klik(g.dataset.id); }
        });
    }

    var api = {
        svg: akar,
        pos: pos,
        simpul: simpul,
        denyut: denyut,
        tandai: function (id, kelas) {
            var g = simpul(id);
            if (g) { g.classList.remove(kelas); void g.getBoundingClientRect(); g.classList.add(kelas); }
        },
        kabel: function (a, b) {
            return akar.querySelector('[data-kabel="' + a + '|' + b + '"]') || akar.querySelector('[data-kabel="' + b + '|' + a + '"]');
        },
        nyalakan: function (a, b, kelas) {
            var k = api.kabel(a, b);
            if (k) k.setAttribute('class', 'kabel nyala ' + (kelas || ''));
        },
        padamkan: function () {
            akar.querySelectorAll('.kabel').forEach(function (k) { k.setAttribute('class', 'kabel'); });
        },
        bersih: function () {
            api.padamkan();
            efek.innerHTML = '';
            paket.setAttribute('hidden', '');
            paket.setAttribute('class', 'paket');
            akar.querySelectorAll('.simpul').forEach(function (g) { g.classList.remove('aktif', 'sampai', 'gagal'); });
        },
        paketDi: function (id, label, kelas) {
            var p = pos[id];
            taruhPaket(p.x, p.y - 4);
            paket.removeAttribute('hidden');
            api.label(label || '', kelas);
        },
        label: function (teks, kelas) {
            paket.querySelector('.paket-label').textContent = teks || '';
            paket.setAttribute('class', 'paket' + (kelas ? ' ' + kelas : ''));
        },
        // amplop jalan ke simpul keId, kabel yang dilewati ikut menyala
        kirim: function (keId, ms, kelasKabel) {
            var dari = { x: posPaket.x, y: posPaket.y }, ke = { x: pos[keId].x, y: pos[keId].y - 4 };
            var asal = null;
            Object.keys(pos).forEach(function (k) { if (pos[k].x === dari.x && pos[k].y - 4 === dari.y) asal = k; });
            if (asal) api.nyalakan(asal, keId, kelasKabel);
            return gerakkan(ms || 700, function (t) { taruhPaket(dari.x + (ke.x - dari.x) * t, dari.y + (ke.y - dari.y) * t); });
        },
        sembunyikan: function () { paket.setAttribute('hidden', ''); },
        // stempel "dok": muncul besar lalu mengecil ke ukuran asli
        cap: function (id, teks) {
            var p = pos[id], ns = 'http://www.w3.org/2000/svg';
            var g = document.createElementNS(ns, 'g');
            var dasarT = 'translate(' + p.x + ' ' + (p.y - 64) + ') rotate(-7)';
            g.setAttribute('transform', dasarT);
            g.innerHTML = '<rect class="cap-lingkar" x="-34" y="-18" width="68" height="36"/><text class="cap-anim" y="6">' + amankan(teks) + '</text>';
            efek.appendChild(g);
            bunyikan('cap');
            return gerakkan(260, function (t) { g.setAttribute('transform', dasarT + ' scale(' + (1.9 - 0.9 * t) + ')'); g.style.opacity = String(0.2 + 0.8 * t); })
                .then(function () { return tunggu(650); })
                .then(function () { g.remove(); });
        },
        silang: function (id) {
            var ns = 'http://www.w3.org/2000/svg';
            var g = document.createElementNS(ns, 'g');
            g.setAttribute('transform', 'translate(' + posPaket.x + ' ' + posPaket.y + ')');
            g.innerHTML = '<path class="silang" d="M-14 -14L14 14M14 -14L-14 14"/>';
            efek.appendChild(g);
            api.tandai(id, 'gagal');
        }
    };
    return api;
}

// ===== dipasang di setiap halaman =====
function pakaiPengaturan() {
    document.documentElement.classList.toggle('gerak-kurang', gerakDiminta());
    var t = ambil('tbl-suara');
    if (t) {
        var on = suaraNyala();
        t.setAttribute('aria-pressed', String(on));
        t.setAttribute('aria-label', on ? 'Suara nyala, klik untuk mematikan' : 'Suara mati, klik untuk menyalakan');
        t.innerHTML = ikonCap(on ? 'suara' : 'bisu');
    }
}

document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-ikon]').forEach(function (s) {
        s.classList.add('ikon');
        s.innerHTML = ikonCap(s.getAttribute('data-ikon'));
        s.setAttribute('aria-hidden', 'true');
    });
    pakaiPengaturan();
    // di HP tab map bisa kepotong, geser biar tab aktif kelihatan
    var tabAktif = document.querySelector('.tab-map [aria-current="page"]');
    if (tabAktif && tabAktif.parentNode.scrollWidth > tabAktif.parentNode.clientWidth) {
        tabAktif.parentNode.scrollLeft = tabAktif.offsetLeft - 40;
    }
    var t = ambil('tbl-suara');
    if (t) t.addEventListener('click', function () {
        aturSuara(!suaraNyala());
        pakaiPengaturan();
        bunyikan('klik');
    });
    document.addEventListener('click', function (e) {
        var b = e.target.closest('button.tombol');
        if (b && !b.disabled) bunyikan('klik');
    });
});

// ===== jalannya satu loket =====
// cfg: id, cerita, tujuan[], tahap [{judul, petunjuk, bantuan, buat(wadah, api)}], batas [salah maks 3 bintang, 2 bintang], target detik
function bukaLoket(cfg) {
    var idx = DAFTAR_LOKET.map(function (l) { return l.id; }).indexOf(cfg.id), info = DAFTAR_LOKET[idx];
    var utama = ambil('utama');
    var st = { salah: 0, bantuan: 0, detik: 0, tahap: 0, bantuanDilihat: {}, jam: null, selesai: false };

    if (!loketTerbuka(idx)) {
        utama.innerHTML = '<section class="lembar resi"><span class="cap-pos">Tutup</span><h2>' + ikonCap('gembok', 'ikon') + ' Loket ini masih tutup</h2>' +
            '<p>Beresin dulu <b>Loket ' + idx + ': ' + DAFTAR_LOKET[idx - 1].judul + '</b>. Paket harus lewat loket satu per satu.</p>' +
            '<div class="deret-tombol"><a class="tombol tombol-tinta" href="hal-peta.html">' + ikonCap('peta') + ' Ke peta loket</a></div></section>';
        return;
    }

    var rekor = catatanLoket(cfg.id);
    var noResi = 'P8-LKT-0' + info.no + '-' + (1000 + info.no * 137);
    var pembuka = bikin('section', 'lembar resi');
    pembuka.id = 'pembuka';
    pembuka.innerHTML = '<div class="resi-kop"><span class="perangko">' + info.no + '</span><div><span class="resi-label">Formulir kiriman · Loket ' + info.no + '</span>' +
        '<h2>' + info.judul + '</h2></div><span class="cap-pos">' + (info.jenis === 'baru' ? 'game baru' : 'misi web +') + '</span></div>' +
        (cfg.cerita ? '<p>' + cfg.cerita + '</p>' : '') +
        '<dl class="resi-isian">' +
        '<dt>No. resi</dt><dd class="resi-no">' + noResi + '</dd>' +
        '<dt>Isi kiriman</dt><dd><ul>' + cfg.tujuan.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></dd>' +
        '<dt>Rute</dt><dd><ol>' + cfg.tahap.map(function (t) { return '<li>' + t.judul + '</li>'; }).join('') + '</ol></dd>' +
        '<dt>Ongkos</dt><dd>3 bintang kalau salah maks. ' + cfg.batas[0] + ' kali tanpa bantuan. Cepat = skor tambah.</dd>' +
        '</dl>' +
        (rekor && rekor.selesai ? '<p class="catatan">Rekor kamu: ' + gambarBintang(rekor.bintang) + ' skor <b>' + rekor.skor + '</b>. Main lagi kalau mau naik.</p>' : '') +
        '<div class="deret-tombol"><button type="button" class="tombol tombol-stempel" id="tbl-mulai">' + ikonCap('stempel') + ' Buka loket</button><a class="tombol tombol-garis" href="hal-peta.html">' + ikonCap('peta') + ' Peta</a></div>';
    utama.appendChild(pembuka);

    var papan = bikin('section', 'papan');
    papan.setAttribute('aria-label', 'Status loket');
    papan.hidden = true;
    papan.innerHTML = '<span class="cap-info" id="hud-tahap">' + ikonCap('amplop') + ' Tahap 1/' + cfg.tahap.length + '</span>' +
        '<span class="cap-info" id="hud-salah">' + ikonCap('silang') + ' Salah 0</span>' +
        '<span class="cap-info" id="hud-waktu">' + ikonCap('jam') + ' 00:00</span>' +
        '<span class="cap-info" id="hud-bantuan">' + ikonCap('lampu') + ' Bantuan 0</span>' +
        '<button type="button" class="tombol tombol-mini" id="tbl-bantuan">' + ikonCap('tanya') + ' Bantuan</button>' +
        '<div class="bilah" aria-hidden="true"><span id="hud-bilah"></span></div>';
    utama.appendChild(papan);
    var arena = bikin('section', '');
    arena.id = 'arena';
    utama.appendChild(arena);

    var dlgB = bikin('dialog', 'surat-dialog');
    dlgB.id = 'dlg-bantuan';
    dlgB.setAttribute('aria-labelledby', 'dlg-bantuan-judul');
    document.body.appendChild(dlgB);
    var dlgH = bikin('dialog', 'surat-dialog');
    dlgH.id = 'dlg-hasil';
    dlgH.setAttribute('aria-labelledby', 'dlg-hasil-judul');
    document.body.appendChild(dlgH);

    function segarPapan() {
        ambil('hud-tahap').innerHTML = ikonCap('amplop') + ' Tahap ' + Math.min(st.tahap + 1, cfg.tahap.length) + '/' + cfg.tahap.length;
        ambil('hud-salah').innerHTML = ikonCap('silang') + ' Salah ' + st.salah;
        ambil('hud-bantuan').innerHTML = ikonCap('lampu') + ' Bantuan ' + st.bantuan;
        ambil('hud-bilah').style.width = (st.tahap / cfg.tahap.length * 100) + '%';
    }
    var api = {
        salah: function (n) { st.salah += (n || 1); segarPapan(); },
        umumkan: bacakan,
        st: st
    };

    function tampilTahap() {
        var t = cfg.tahap[st.tahap];
        segarPapan();
        arena.innerHTML = '';
        var kertas = bikin('div', 'lembar tahap');
        kertas.innerHTML = '<div class="tahap-judul"><span class="tahap-no">Tahap ' + (st.tahap + 1) + '/' + cfg.tahap.length + '</span><h2 tabindex="-1">' + t.judul + '</h2></div>' +
            (t.petunjuk ? '<p class="petunjuk">' + t.petunjuk + '</p>' : '') + '<div class="isi-tahap"></div><div class="lanjut-tahap"></div>';
        arena.appendChild(kertas);
        var isi = kertas.querySelector('.isi-tahap'), lanjut = kertas.querySelector('.lanjut-tahap');
        var sudah = false;
        api.selesai = function () {
            if (sudah) return;
            sudah = true;
            var akhir = st.tahap === cfg.tahap.length - 1;
            lanjut.innerHTML = '<div class="tanggapan-isi tanggapan-benar" style="margin-top:14px">' + ikonCap('centang') + '<div><strong>Tahap ' + (st.tahap + 1) + ' beres!</strong></div></div>' +
                '<div class="deret-tombol"><button type="button" class="tombol tombol-stempel" id="tbl-lanjut">' + ikonCap('lanjut') + (akhir ? ' Tutup loket' : ' Lanjut tahap ' + (st.tahap + 2)) + '</button></div>';
            var b = ambil('tbl-lanjut');
            b.addEventListener('click', function () {
                st.tahap++;
                if (akhir) tutupLoket();
                else {
                    tampilTahap();
                    window.scrollTo({ top: arena.offsetTop - 20, behavior: gerakDikurangi() ? 'auto' : 'smooth' });
                }
            });
            setTimeout(function () {
                b.focus({ preventScroll: true });
                b.scrollIntoView({ behavior: gerakDikurangi() ? 'auto' : 'smooth', block: 'nearest' });
            }, 60);
            bacakan('Tahap ' + (st.tahap + 1) + ' selesai.');
        };
        t.buat(isi, api);
        if (st.tahap > 0) kertas.querySelector('h2').focus({ preventScroll: true });
    }

    function bukaBantuan() {
        var t = cfg.tahap[st.tahap];
        if (!t) return;
        function tampilIsi() {
            dlgB.innerHTML = '<div class="isi-surat"><h2 id="dlg-bantuan-judul">' + ikonCap('lampu', 'ikon') + ' Bantuan tahap ' + (st.tahap + 1) + '</h2><div>' + t.bantuan + '</div>' +
                '<div class="deret-tombol"><button type="button" class="tombol tombol-tinta" id="tbl-tutup-bantuan">Oke, tutup</button></div></div>';
            ambil('tbl-tutup-bantuan').addEventListener('click', function () { dlgB.close(); });
        }
        if (st.bantuanDilihat[st.tahap]) tampilIsi();
        else {
            dlgB.innerHTML = '<div class="isi-surat"><h2 id="dlg-bantuan-judul">' + ikonCap('lampu', 'ikon') + ' Buka bantuan?</h2>' +
                '<p>Bantuan kasih petunjuk tahap ini, tapi <b>bintang berkurang 1</b> (minimal tetap 1) dan skor -10.</p>' +
                '<div class="deret-tombol"><button type="button" class="tombol tombol-stempel" id="tbl-ya-bantuan">Ya, buka</button><button type="button" class="tombol tombol-garis" id="tbl-batal-bantuan">Nggak jadi</button></div></div>';
            ambil('tbl-ya-bantuan').addEventListener('click', function () {
                st.bantuanDilihat[st.tahap] = true;
                st.bantuan++;
                segarPapan();
                tampilIsi();
                ambil('tbl-tutup-bantuan').focus();
            });
            ambil('tbl-batal-bantuan').addEventListener('click', function () { dlgB.close(); });
        }
        dlgB.showModal();
    }

    function hitungNilai() {
        var b = st.salah <= cfg.batas[0] ? 3 : st.salah <= cfg.batas[1] ? 2 : 1;
        if (st.bantuan > 0) b = Math.max(1, b - 1);
        var pokok = Math.max(30, 80 - 4 * st.salah - 10 * st.bantuan);
        var tg = cfg.target || 300;
        var bonus = st.detik <= tg ? 20 : Math.max(0, Math.round(20 * (1 - (st.detik - tg) / (tg * 2))));
        return { bintang: b, skor: pokok + bonus };
    }

    function tutupLoket() {
        clearInterval(st.jam);
        st.selesai = true;
        var h = hitungNilai(), lama = catatanLoket(cfg.id), rekorBaru = !lama || !lama.selesai || h.skor > lama.skor;
        var c = lama || { kali: 0 };
        c.kali = (c.kali || 0) + 1;
        if (rekorBaru) { c.skor = h.skor; c.salah = st.salah; c.bantuan = st.bantuan; c.detik = st.detik; }
        c.bintang = Math.max(c.bintang || 0, h.bintang);
        c.selesai = true;
        simpanCatatanLoket(cfg.id, c);
        segarPapan();
        var berikut = DAFTAR_LOKET[idx + 1];
        var pesan = h.bintang === 3 ? 'Mantap, semua paket sampai tanpa nyasar.' : h.bintang === 2 ? 'Lancar, dikit lagi sempurna.' : 'Paket sampai juga. Ulang lagi buat ngejar 3 bintang.';
        dlgH.innerHTML = '<div class="isi-surat" style="text-align:center"><span class="cap-pos">Terkirim</span>' +
            '<h2 id="dlg-hasil-judul">Loket ' + info.no + ': ' + info.judul + '</h2>' + gambarBintang(h.bintang, 'bintang-besar') + '<p>' + pesan + '</p>' +
            '<div class="rekap" style="text-align:left"><div>Skor<b>' + h.skor + '</b></div><div>Salah<b>' + st.salah + '</b></div><div>Waktu<b>' + formatJam(st.detik) + '</b></div><div>Bantuan<b>' + st.bantuan + '</b></div></div>' +
            (rekorBaru ? '<p class="catatan">Rekor baru disimpan.</p>' : '<p class="petunjuk">Rekor lama (skor ' + lama.skor + ') masih lebih tinggi, jadi itu yang disimpan.</p>') +
            '<div class="deret-tombol" style="justify-content:center">' +
            (berikut ? '<a class="tombol tombol-stempel" id="tbl-berikut" href="' + berikut.file + '">' + ikonCap('lanjut') + ' Loket ' + berikut.no + '</a>'
                : '<a class="tombol tombol-stempel" id="tbl-berikut" href="hal-kuis.html">' + ikonCap('piala') + ' Kuis akhir</a>') +
            '<a class="tombol tombol-tinta" href="hal-peta.html">' + ikonCap('peta') + ' Peta</a><button type="button" class="tombol tombol-garis" id="tbl-ulang">' + ikonCap('ulang') + ' Ulang</button></div></div>';
        dlgH.showModal();
        bunyikan('menang');
        ambil('tbl-ulang').addEventListener('click', function () { window.location.reload(); });
        ambil('tbl-berikut').focus();
        arena.innerHTML = '<div class="lembar"><p>Loket beres dengan ' + gambarBintang(h.bintang) + ' skor <b>' + h.skor + '</b>.</p>' +
            '<div class="deret-tombol"><a class="tombol tombol-tinta" href="hal-peta.html">' + ikonCap('peta') + ' Peta</a></div></div>';
    }

    ambil('tbl-mulai').addEventListener('click', function () {
        pembuka.hidden = true;
        papan.hidden = false;
        st.jam = setInterval(function () {
            if (document.hidden || st.selesai) return;
            st.detik++;
            ambil('hud-waktu').innerHTML = ikonCap('jam') + ' ' + formatJam(st.detik);
        }, 1000);
        tampilTahap();
    });
    ambil('tbl-bantuan').addEventListener('click', bukaBantuan);
    return api;
}
