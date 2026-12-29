/* ISI PETUNJUK (pemilik 28-29 Des: "menjelaskan semua detail fungsi, ini buat apa, apa yang terjadi setelah diketuk").
   Tiap langkah = satu barang di layar: `nama` (untuk daftar cetak), `cari` (selektor) dan/atau `kata` (tulisan tombolnya), `teks` = buat apa + akibatnya.
   ATURAN: tombol baru / akibat yang berubah → perbarui langkahnya di sini pada commit yang sama. Kalimat pendek, bahasa sehari-hari, akibat harus sesuai kode. */
export type Langkah = { nama: string; cari?: string; kata?: string; teks: string; gerak?: "kiri" | "kanan" };
/** `ada` = tanda bahwa tempat itu sedang terbuka (popup/lembar). Tanpa `ada` = tab biasa. */
export type Tempat = { id: string; judul: string; ada?: string; langkah: Langkah[] };

export const TEMPAT: Tempat[] = [
  { id: "preorder", judul: "Pre-order", langkah: [
    { nama: "Tanggal", cari: '[aria-label="Ganti tanggal"]', teks: "Pesanan untuk tanggal ini. Ketuk untuk pindah hari atau mengubah jam tutup." },
    { nama: "Buka / Tutup", cari: '[aria-label^="Pre-order "]', teks: "Hijau: orang tua bisa pesan. Kalau diketuk, langsung tutup. Merah: sedang tutup, ketuk untuk membuka." },
    { nama: "Pesanan, Sudah, Belum", cari: "[data-sorot=angka]", teks: "Ketuk Belum, yang tampil hanya yang belum dikemas. Ketuk Pesanan untuk melihat semua lagi." },
    { nama: "Cari nama", cari: '[aria-label="Cari nama pemesan"]', teks: "Ketik nama anak, pesanannya langsung muncul." },
    { nama: "Bagikan", cari: '[aria-label="Bagikan Link"]', teks: "Kirim link pemesanan ke orang tua lewat WA. Pesannya bisa diubah dulu." },
    { nama: "Rekap Masak", cari: '[aria-label="Rekap Masak"]', teks: "Berapa porsi yang harus dimasak. Ketuk nama menu untuk lihat siapa yang pesan." },
    { nama: "Cetak", cari: '[aria-label="Cetak"]', teks: "Cetak daftar pesanan, struk kecil atau A4. Bisa juga dikirim ke WA." },
    { nama: "Tingkat", cari: "[data-sorot=rel]", teks: "Ketuk TK atau SMP, yang tampil hanya tingkat itu." },
    { nama: "Kotak centang", cari: '[aria-label^="Tandai "][aria-label$=" sudah dikemas"]', teks: "Sudah dikemas? Centang di sini. Jamnya tercatat sendiri. Salah? Ketuk lagi." },
  ] },
  { id: "penjualan", judul: "Penjualan", langkah: [
    { nama: "Kalender", cari: '[aria-label="Tanggal transaksi"]', teks: "Lupa mencatat kemarin? Pilih tanggalnya di sini, lalu catat seperti biasa." },
    { nama: "Kategori", cari: "[data-sorot=rel]", teks: "Ketuk satu kelompok, makanan lain disembunyikan dulu." },
    { nama: "Makanan", cari: "[data-sorot=jajan]", teks: "Anak jajan? Ketuk makanannya, lalu Lihat Pesanan di bawah. Beli dua? Ketuk dua kali." },
  ] },
  { id: "pesanan", judul: "Penjualan, lembar Pesanan", ada: '[role=dialog][aria-label="Pesanan"]', langkah: [
    { nama: "Tambah dan kurang", cari: '[aria-label="Tambah"]', teks: "Tambah satu. Tong sampah di sebelahnya untuk menghapus." },
    { nama: "Tunai", kata: "^Tunai$", teks: "Sudah bayar. Langsung tercatat Lunas. Salah? Ketuk Urungkan yang muncul di bawah." },
    { nama: "Tagihan", kata: "^Tagihan$", teks: "Belum bayar. Isi nama anaknya, lalu masuk ke Utang." },
  ] },
  { id: "tagihan", judul: "Transaksi", langkah: [
    { nama: "Tagih", cari: '[aria-label="Tagih semua yang masih utang"]', teks: "Menagih semua yang belum bayar, satu per satu, lewat WA." },
    { nama: "Filter", cari: '[aria-label="Filter dan urutan"]', teks: "Pilih yang mau dilihat, misalnya hari ini saja atau yang belum ditagih saja." },
    { nama: "Utang", kata: "^Utang$", teks: "Yang belum bayar ada di sini." },
    { nama: "Lunas", kata: "^Lunas$", teks: "Yang sudah bayar pindah ke sini. Salah tandai? Bisa dikembalikan ke Utang." },
    { nama: "Dibatalkan", kata: "^Dibatalkan$", teks: "Pesanan yang batal. Masih bisa dipulihkan." },
    { nama: "Ketuk nama", cari: "[data-sorot=utang]", teks: "Ketuk nama untuk melihat tanggal apa saja yang belum dibayar." },
    { nama: "Geser nama ke kiri", cari: "[data-sorot=utang]", gerak: "kiri", teks: "Geser ke kiri untuk Tagih atau Lunas. Lebih dari satu tanggal? Nanti pilih dulu yang sudah dibayar." },
    { nama: "Geser nama ke kanan", cari: "[data-sorot=utang]", gerak: "kanan", teks: "Geser ke kanan untuk membatalkan semua pesanan anak ini. Salah? Ketuk Urungkan." },
  ] },
  { id: "tagih", judul: "Transaksi, layar Tagih", ada: '[aria-label="Isi pesan"]', langkah: [
    { nama: "Isi pesan", cari: '[aria-label="Isi pesan"]', teks: "Pesan yang akan dikirim. Ketuk kalau mau mengubah kata-katanya." },
    { nama: "Gabung anak", cari: '[aria-label^="Gabung dengan "], [aria-label="Tambah anak"]', teks: "Gabungkan tagihan kakak dan adik jadi satu pesan." },
    { nama: "Salin", cari: '[aria-label="Salin pesan"]', teks: "Hanya menyalin pesannya. Belum dianggap ditagih." },
    { nama: "Buka WA", kata: "^Buka WA$", teks: "WA terbuka, tinggal tekan kirim di sana. Di sini langsung tercatat Ditagih, lalu pindah ke anak berikutnya." },
    { nama: "Panah kanan", cari: '[aria-label="Lewati"]', teks: "Lewati anak ini. Tidak ditagih, tetap ada di Utang." },
  ] },
  { id: "panjang", judul: "Transaksi, teks tagihan terlalu panjang", ada: "[data-panjang]", langkah: [
    { nama: "Teks terlalu panjang", cari: "[data-panjang]", teks: "Pesan sepanjang ini tidak bisa terisi sendiri di WA. Harus disalin manual." },
    { nama: "Salin manual", cari: '[aria-label="Salin pesan"], [aria-label=Tersalin]', teks: "Teks terlalu panjang? Ketuk Salin dulu." },
    { nama: "Buka WA, lalu tempel", kata: "^Buka WA$", teks: "Sesudah disalin, Buka WA. Tahan kolom ketik di sana, pilih Tempel, baru kirim." },
  ] },
  { id: "lunaskan", judul: "Transaksi, pilih tanggal yang dibayar", ada: "[data-sorot=lunaskan]", langkah: [
    { nama: "Centang tanggal", cari: "[data-sorot=lunaskan]", teks: "Bayar sebagian? Lepas centang tanggal yang belum dibayar. Itu tetap jadi utang." },
    { nama: "Tombol Lunas", kata: "^Lunas Rp", teks: "Jumlah ini harus sama dengan uang yang diterima. Ketuk, yang dicentang jadi Lunas." },
  ] },
  { id: "struk", judul: "Transaksi, struk satu pesanan", ada: "[data-sorot=struk]", langkah: [
    { nama: "Tandai Lunas", kata: "^Tandai Lunas$", teks: "Sudah bayar? Ketuk ini. Hanya pesanan ini yang jadi Lunas." },
    { nama: "Tagih", kata: "^Tagih$", teks: "Kirim tagihan pesanan ini saja lewat WA." },
    { nama: "Ubah", cari: "[data-sorot=ubah]", teks: "Salah tanggal? Pilih tanggal yang benar di sini." },
    { nama: "Batalkan", kata: "^Batalkan$", teks: "Pesanan batal dan pindah ke Dibatalkan. Tidak hilang." },
  ] },
  { id: "strukBatal", judul: "Transaksi, struk yang dibatalkan", ada: "[data-sorot=struk-batal]", langkah: [
    { nama: "Pulihkan", kata: "^Pulihkan$", teks: "Pesanan yang batal dikembalikan seperti semula." },
    { nama: "Buang", kata: "^Buang$", teks: "Masuk Sampah. Masih bisa diambil lagi selama 30 hari." },
  ] },
  { id: "menu", judul: "Menu", langkah: [
    { nama: "Kalender", cari: '[aria-label="Pilih tanggal lain"]', teks: "Menu diatur per hari. Pilih harinya di sini, atau ketuk tanggal di bawahnya." },
    { nama: "Preview PO", kata: "^Preview PO$", teks: "Lihat menu yang akan tampil ke orang tua." },
    { nama: "Tanda +", cari: '[aria-label="Tambah menu atau Menu Tetap"]', teks: "Tambah makanan baru, atau atur Menu Tetap, yaitu menu yang hampir tiap hari dijual." },
    { nama: "Kelompok", cari: "[data-sorot=rel]", teks: "Ketuk satu kelompok. Perlu diatur artinya menu itu belum punya kelompok." },
    { nama: "Nama makanan", cari: "[data-sorot=menu]", teks: "Ketuk namanya untuk mengubah nama, harga, atau ukuran." },
    { nama: "Garpu", cari: '[aria-label="Tersedia di Pre-order"]', teks: "Kuning artinya bisa dipesan di hari itu. Sesudah memilih, ketuk Simpan. Kalau tidak, orang tua belum melihatnya." },
    { nama: "Keranjang", cari: '[aria-label="Tersedia di Penjualan"]', teks: "Kuning artinya muncul di Penjualan. Langsung berlaku, tidak perlu Simpan." },
  ] },
  { id: "kantin", judul: "Kantin", langkah: [
    { nama: "Ikon orang", cari: "[aria-label=Akun]", teks: "Nama kantin, akun, panduan, printer, dan petunjuk ini." },
    { nama: "Tameng", cari: '[aria-label^="Kesehatan"]', teks: "Merah artinya ada yang perlu dicek, misalnya pesanan tercatat dua kali. Hijau artinya aman." },
    { nama: "Kartu uang, diketuk", cari: "[data-depan] > *", teks: "Uang masuk bulan ini. Ketuk untuk melihat per hari, siapa yang belum bayar, dan menu terlaris." },
    { nama: "Kartu uang, diusap", cari: "[data-depan] > *", gerak: "kanan", teks: "Usap untuk melihat bulan lain." },
    { nama: "Catatan", cari: '[aria-label="Buka semua catatan"]', teks: "Siapa yang pesan, bayar, atau batal, dan siapa yang mencatatnya." },
    { nama: "Edit", kata: "^Edit$", teks: "Nama atau kelas anak salah? Perbaiki di sini." },
    { nama: "Waktu", kata: "^Waktu$", teks: "Atur jam ambil tiap tingkat. Lewat jam itu, pesanan ditandai telat." },
    { nama: "Tagihan", kata: "^Tagihan$", teks: "Ubah kata-kata di pesan tagihan dan nomor rekening." },
    { nama: "Sampah", cari: '[aria-label^="Sampah"]', teks: "Yang dibuang disimpan 30 hari di sini. Bisa dipulihkan." },
  ] },
];
