// halaman atur: suara, animasi, nama, reset
document.addEventListener('DOMContentLoaded', function () {
    var pesan = ambil('pesan-atur');

    function segarkanSaklar() {
        ambil('saklar-suara').setAttribute('aria-checked', String(suaraNyala()));
        ambil('saklar-gerak').setAttribute('aria-checked', String(gerakDiminta()));
        ambil('isi-nama2').value = namaPemain();
        pakaiPengaturan();
    }

    ambil('saklar-suara').addEventListener('click', function () {
        aturSuara(!suaraNyala());
        segarkanSaklar();
        bunyikan('klik');
        pesan.textContent = suaraNyala() ? 'Suara nyala.' : 'Suara mati.';
    });

    ambil('saklar-gerak').addEventListener('click', function () {
        aturGerak(!gerakDiminta());
        segarkanSaklar();
        bunyikan('klik');
        pesan.textContent = gerakDiminta() ? 'Animasi dikurangi.' : 'Animasi normal lagi.';
    });

    ambil('form-nama2').addEventListener('submit', function (e) {
        e.preventDefault();
        var v = ambil('isi-nama2').value.replace(/\s+/g, ' ').trim();
        if (v.length < 2) { pesan.textContent = 'Nama minimal 2 huruf.'; return; }
        simpanNama(v);
        pesan.textContent = 'Nama disimpan: ' + v + '.';
        bunyikan('benar');
    });

    // reset pakai konfirmasi dulu, jangan langsung hapus
    ambil('tbl-reset').addEventListener('click', function () {
        ambil('konfirmasi-reset').hidden = false;
        ambil('tbl-reset-batal').focus();
    });
    ambil('tbl-reset-batal').addEventListener('click', function () {
        ambil('konfirmasi-reset').hidden = true;
        ambil('tbl-reset').focus();
    });
    ambil('tbl-reset-ya').addEventListener('click', function () {
        hapusProgres();
        ambil('konfirmasi-reset').hidden = true;
        pesan.textContent = 'Progres dihapus. Loket 2 sampai 6 tutup lagi.';
        bacakan('Progres dihapus.');
        ambil('tbl-reset').focus();
    });

    segarkanSaklar();
});
