# Fortex Physics

Platform pembelajaran fisika digital yang interaktif melalui visualisasi dan simulasi. Setiap simulasi dikemas sebagai **berkas kasus** ala detektif yang dimana siswa/user dapat membuat prediksi atas kasus, bereksperimen, mengumpulkan achivement/lencana, lalu membaca penjelasan konsepnya.

## Latar belakang

Banyak siswa hanya menghafal rumus fisika tanpa memahami sebabnya, sehingga miskonsepsi (misalnya "benda berat selalu menang di jungkat-jungkit") bertahan. Dikarenakan penyediaan tempat laboratorium yang asli itu sangat mahal dan tidak selalu tersedia. Solusinya yakni dengan pembuatan website simulasi pembelajaran fisika yang interaktif sehingga dapat memungkinkan siswa untuk mengubah variabel, melihat hasilnya langsung secara visual, dan menguji dugaan tanpa biaya sepeser pun dan tentunya tanpa risiko.

## Tujuan

Membangun sebuah platform pembelajaran digital yang interaktif melalui visualisasi dan simulasi, agar siswa dapat memahami konsep fisika lewat siklus **prediksi → eksperimen → penjelasan**, gratis di website, tanpa instalasi dan tanpa akun/login.

## Fitur

- **4 simulasi interaktif**
  - Keseimbangan: torsi dan jungkat-jungkit
  - Rangkaian listrik DC: hukum Ohm, seri/paralel, sekring
  - Gaya dan gerak: gesekan, grafik v–t dan x–t, tarik tambang
  - Balon dan listrik statis: muatan, polarisasi, gaya Coulomb
- **Mode Lab Bebas** untuk memberi kebebasan ekspresi untuk melakukan eksperimen tanpa tujuan khusus.
- **Mode Penyelidikan**: 3 misi bertingkat per kasus dengan poin, petunjuk, dan lencana.
- **Markas Detektif**: beranda berisi papan bukti, cap TERPECAHKAN, dan papan Achievement.
- **Progres tersimpan** otomatis di browser bawaan (localStorage).
- **Mudah diakses**: responsif untuk berbagai tampilan seperti ponsel, lalu bisa dipakai dengan keyboard dan layar sentuh juga, serta aksesbilitas seperti penyesuaian tema terang/gelap, opsi kurangi gerak, dan dukungan pembaca layar.

## Tech stack

- HTML, CSS, dan JavaScript (ES Modules), 
- Canvas 2D dan SVG untuk visualisasi
- Web Audio API untuk efek suara
- Node.js test runner (`node --test`) untuk pengujian logika fisika
- Deploy statis di Vercel

## Cara penggunaan

**Menjalankannya secara lokal** (menggunakan server statis):

```bash
python3 -m http.server 8080   # buka di http://localhost:8080
# atau
npx serve
```

**Menjalankan tes untuk rumus dan logika :**

```bash
npm test
```

**Langkah-langkah menggunakan websitenya :**

1. Buka Markas Detektif dan pilih satu berkas kasus.
2. Pilih **Lab Bebas** untuk mencoba bebas, atau **Mode Penyelidikan** untuk mengerjakan misi.
3. Pada mode misi : pilih kunci prediksi, lalu lakukan eksperimen, kemudian periksa barang bukti, dan baca penjelasan konsepnya.
4. Selesaikan 3 misi untuk memecahkan kasus dan mengumpulkan achievment.

**Link Deployment:**
`fortex-physics.vercel.app` 
