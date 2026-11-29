/** Data berkas kasus: judul, cerita, konsep, dan daftar misi tiap simulasi. */
export const MISSIONS_PER_CASE = 3;
export const LEVELS = ['mudah', 'sedang', 'sulit'];
export const LEVEL_LABEL = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' };
export const LEVEL_STARS = { mudah: '★☆☆', sedang: '★★☆', sulit: '★★★' };

export const CASES = [
  {
    id: 'timbangan-palsu', no: 1, sim: 'balance', judul: 'Timbangan Palsu', simulasi: 'Keseimbangan',
    ringkas: 'Seorang pedagang dituduh memakai timbangan curang. Buktikan dengan torsi.',
    cerita: 'Pasar pagi geger: pembeli menuduh timbangan jungkat-jungkit seorang pedagang tidak jujur. Tugasmu menguji papan itu, menimbang barang bukti misterius, dan membuktikan siapa yang benar, hanya dengan hitungan torsi.',
    konsep: [
      'Torsi (momen gaya) bergantung pada gaya dan jarak ke tumpu: τ = m·g·x.',
      'Papan seimbang bila jumlah torsi searah dan berlawanan jarum jam sama: Στ = 0.',
      'Massa yang tidak diketahui dapat dihitung dari posisi seimbangnya.'
    ],
    miskonsepsi: '“Benda yang lebih berat selalu menang di jungkat-jungkit.” Padahal jaraknya ke tumpu sama menentukan.',
    rumus: 'τ = m · g · x,   Στ = 0',
    misi: [
      { judul: 'Seimbangkan dengan dua beban', level: 'mudah' },
      { judul: 'Seimbangkan dengan tiga beban', level: 'sedang' },
      { judul: 'Timbang barang bukti misterius', level: 'sulit' }
    ]
  },
  {
    id: 'korsleting-misterius', no: 2, sim: 'circuit', judul: 'Korsleting Misterius', simulasi: 'Rangkaian Listrik DC',
    ringkas: 'Lampu padam, sekring putus. Telusuri rangkaian dan temukan penyebabnya.',
    cerita: 'Listrik sebuah toko mendadak mati dan sekringnya putus. Pemilik toko curiga ada sabotase. Rakit ulang rangkaiannya, ukur arus dan tegangan, lalu cari tahu apa yang sebenarnya terjadi.',
    konsep: [
      'Hukum Ohm: arus I = V / R.',
      'Hambatan seri dijumlahkan; pada susunan paralel arus terbagi dan hambatan ekuivalen mengecil.',
      'Daya P = I²R; arus berlebih memutus sekring, dan hubung singkat berbahaya.'
    ],
    miskonsepsi: '“Arus habis dipakai lampu pertama sehingga lampu berikutnya lebih redup.” Pada rangkaian seri, arus yang sama mengalir di semua komponen.',
    rumus: 'V = I · R,   P = I² · R',
    misi: [
      { judul: 'Mengapa lampu padam?', level: 'mudah' },
      { judul: 'Seri atau paralel?', level: 'sedang' },
      { judul: 'Cegah sekring putus', level: 'sulit' }
    ]
  },
  {
    id: 'jejak-rem', no: 3, sim: 'forces', judul: 'Jejak Rem', simulasi: 'Gaya dan Gerak',
    ringkas: 'Bekas rem di jalan menyimpan petunjuk. Rekonstruksi kecepatan dan gesekannya.',
    cerita: 'Sebuah mobil berhenti mendadak dan meninggalkan jejak rem panjang di jalan. Polisi butuh rekonstruksi: seberapa besar percepatan dan seberapa jauh mobil meluncur di permukaan yang berbeda.',
    konsep: [
      'Hukum II Newton: a = ΣF / m.',
      'Gesekan statis menahan sampai batas μs·N; setelah bergerak berlaku gesekan kinetik μk·N.',
      'Grafik v–t dan x–t menceritakan gerak benda.'
    ],
    miskonsepsi: '“Benda yang bergerak butuh gaya terus-menerus agar tetap bergerak.” Tanpa gesekan, benda bergerak tetap melaju (Hukum I Newton).',
    rumus: 'ΣF = m · a,   f = μ · N',
    misi: [
      { judul: 'Rekonstruksi percepatan', level: 'mudah' },
      { judul: 'Jarak berhenti jejak rem', level: 'sedang' },
      { judul: 'Tarik tambang antar tim', level: 'sulit' }
    ]
  },
  {
    id: 'sidik-jari-statis', no: 4, sim: 'balloon', judul: 'Sidik Jari Statis', simulasi: 'Balon dan Listrik Statis',
    ringkas: 'Balon menempel di dinding tanpa lem. Siapa yang memindahkan muatannya?',
    cerita: 'Balon pesta menempel di dinding dan serpihan kertas melompat sendiri. Tidak ada lem, tidak ada benang. Telusuri ke mana elektron berpindah dan mengapa benda netral pun ikut tertarik.',
    konsep: [
      'Menggosok memindahkan elektron; muatan total tetap (kekekalan muatan).',
      'Muatan sejenis tolak-menolak dan berbeda jenis tarik-menarik (gaya Coulomb).',
      'Benda netral dapat terpolarisasi sehingga tertarik oleh benda bermuatan.'
    ],
    miskonsepsi: '“Benda netral tidak mungkin ditarik benda bermuatan.” Polarisasi membuat muatan di dekatnya berlawanan jenis.',
    rumus: 'F = k · q₁ · q₂ / r²',
    misi: [
      { judul: 'Mengapa balon menempel?', level: 'mudah' },
      { judul: 'Ke mana elektron pergi?', level: 'sedang' },
      { judul: 'Dua balon saling menolak', level: 'sulit' }
    ]
  }
];

export const LINKS = [
  { from: 'timbangan-palsu', to: 'jejak-rem', label: 'Jumlah = 0 berarti seimbang (torsi atau gaya)' },
  { from: 'jejak-rem', to: 'sidik-jari-statis', label: 'Gaya muncul dari interaksi: gesekan atau Coulomb' },
  { from: 'sidik-jari-statis', to: 'korsleting-misterius', label: 'Muatan diam menjadi arus saat mengalir' }
];

export const getCase = (id) => CASES.find((c) => c.id === id);
export const TOTAL_MISSIONS = CASES.length * MISSIONS_PER_CASE;
