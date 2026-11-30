/** Halaman statis: Tentang (termasuk aksesibilitas dan atribusi) dan Tidak ditemukan. */
import { h } from '../core/ui.js';

export function renderAbout({ outlet }) {
  outlet.replaceChildren(h('div', { class: 'page prose' },
    h('h1', {}, 'Tentang Fortex Physics'),
    h('p', { class: 'lead' }, 'Fortex Physics adalah lab fisika virtual bertema investigasi untuk siswa SMA. Setiap simulasi adalah satu berkas kasus yang dipecahkan lewat siklus prediksi, eksperimen, dan penjelasan konsep.'),
    h('section', {}, h('h2', {}, 'Cara bermain'),
      h('ol', {},
        h('li', {}, 'Pilih berkas kasus di Markas Detektif.'),
        h('li', {}, 'Mode Penyelidikan: kunci prediksimu, lakukan eksperimen, lalu periksa barang bukti.'),
        h('li', {}, 'Dapatkan lencana hanya bila prediksi benar dan eksperimen terverifikasi. Petunjuk (maksimal 2) mengurangi 3 poin masing-masing.'),
        h('li', {}, 'Mode Lab Bebas: bereksperimen tanpa target.'))),
    h('section', {}, h('h2', {}, 'Aksesibilitas'),
      h('ul', {},
        h('li', {}, 'Semua aksi seret punya alternatif keyboard (Tab, panah, Enter, Delete, R).'),
        h('li', {}, 'Tema terang, gelap, atau otomatis; kontras teks minimal 4,5:1.'),
        h('li', {}, 'Tombol “Kurangi gerak” dan dukungan preferensi sistem.'),
        h('li', {}, 'Hasil penting diumumkan ke pembaca layar; ada tautan “Lewati ke konten”.'),
        h('li', {}, 'Suara bersifat opsional dan mati secara bawaan.'))),
    h('section', {}, h('h2', {}, 'Privasi'),
      h('p', {}, 'Tanpa akun dan tanpa pelacak. Poin, lencana, dan pengaturan hanya disimpan di peramban perangkatmu (localStorage).')),
    h('p', {}, h('a', { class: 'btn btn--primary', href: '#/' }, 'Kembali ke Markas Detektif'))));
  return { title: 'Tentang' };
}

export function renderNotFound({ outlet }) {
  outlet.replaceChildren(h('div', { class: 'page prose' },
    h('h1', {}, 'Berkas tidak ditemukan'),
    h('p', { class: 'lead' }, 'Halaman yang kamu cari tidak ada atau sudah dipindahkan.'),
    h('p', {}, h('a', { class: 'btn btn--primary', href: '#/' }, 'Kembali ke Markas Detektif'))));
  return { title: 'Berkas tidak ditemukan' };
}
