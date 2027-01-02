/* ISI PETUNJUK (pemilik 28-29 Des: "menjelaskan semua detail fungsi, ini buat apa, apa yang terjadi setelah diketuk").
   Tiap langkah = satu barang di layar: `nama` (tampil tebal di depan kalimat), `cari` (selektor) dan/atau `kata` (tulisan tombolnya), `teks` = buat apa + akibatnya.
   ATURAN: tombol baru / akibat yang berubah → perbarui langkahnya di sini pada commit yang sama. Kata-katanya TULISAN PEMILIK (29 Des): satu kalimat pendek baku, jangan dipanjangkan; harus sesuai kode. */
export type Langkah = { nama: string; cari?: string; kata?: string; teks: string; gerak?: "kiri" | "kanan"; /** boleh DIUSAP sungguhan (hanya barang yang tidak mengubah data) */ usap?: boolean; /** bagian simulasi: lanjut = barangnya benar-benar diketuk, keranjang asli disimpan dan tidak ada yang tercatat */ ketuk?: boolean; sim?: boolean; /** lanjut = layar ini dibuka sungguhan, dijelaskan, ditutup lagi, lalu petunjuk meneruskan di sini (id Tempat yang punya `tutup`) */ buka?: string };
/** `ada` = tanda bahwa tempat itu sedang terbuka (popup/lembar). Tanpa `ada` = tab biasa. */
export type Tempat = { id: string; judul: string; ada?: string; /** tombol tutupnya, untuk layar yang dibuka petunjuk sendiri (`buka`) */ tutup?: string; langkah: Langkah[] };

export const TEMPAT: Tempat[] = [
  { id: "preorder", judul: "Pre-order", langkah: [
    { nama: "Tanggal", cari: '[aria-label="Ganti tanggal"]', teks: "Pilih tanggal pesanan atau ubah jam tutup." },
    { nama: "Buka / Tutup", cari: '[aria-label^="Pre-order "]', teks: "Atur apakah orang tua bisa memesan." },
    { nama: "Pesanan / Sudah / Belum", cari: "[data-sorot=angka]", teks: "Lihat semua pesanan atau filter berdasarkan status pengemasan." },
    { nama: "Cari nama", cari: '[aria-label="Cari nama pemesan"]', teks: "Cari pesanan berdasarkan nama anak." },
    { nama: "Bagikan", cari: '[aria-label="Bagikan Link"]', teks: "Kirim link pemesanan lewat WhatsApp, atau lihat halaman orang tua." },
    { nama: "Rekap Masak", cari: '[aria-label="Rekap Masak"]', teks: "Lihat jumlah porsi yang harus disiapkan." },
    { nama: "Cetak", cari: '[aria-label="Cetak"]', teks: "Cetak daftar pesanan di struk atau kertas A4." },
    { nama: "Tingkat", cari: "[data-sorot=rel]", teks: "Filter pesanan berdasarkan tingkat." },
    { nama: "Kotak centang", cari: '[aria-label^="Tandai "][aria-label$=" sudah dikemas"]', teks: "Tandai pesanan yang sudah dikemas." },
  ] },
  { id: "penjualan", judul: "Penjualan", langkah: [
    { nama: "Kalender", cari: '[aria-label="Tanggal transaksi"]', teks: "Pilih tanggal penjualan." },
    { nama: "Kategori", cari: "[data-sorot=rel]", teks: "Filter makanan berdasarkan kelompok." },
    /* SIMULASI (pemilik 29 Des): satu contoh dari pilih makanan sampai Kosongkan */
    { nama: "Makanan", cari: "[data-sorot=jajan][data-ukuran], [data-sorot=jajan]", ketuk: true, sim: true, teks: "Pilih makanan yang dibeli anak." },
    { nama: "Ukuran", cari: "[data-sorot=ukuran]", ketuk: true, sim: true, teks: "Pilih ukuran atau jenisnya." },
    { nama: "Lihat Pesanan", kata: "Lihat Pesanan$", ketuk: true, sim: true, teks: "Cek pesanan sebelum dibayar." },
    { nama: "Tambah / Kurang", cari: '[role=dialog] [aria-label="Tambah"]', ketuk: true, sim: true, teks: "Atur jumlah pesanan." },
    { nama: "Tunai", kata: "^Tunai$", sim: true, teks: "Catat pembayaran langsung sebagai Lunas." },
    { nama: "Utang", kata: "^Utang$", sim: true, teks: "Catat pesanan yang belum dibayar." },
    { nama: "Kosongkan", cari: '[aria-label="Kosongkan semua"]', ketuk: true, sim: true, teks: "Hapus semua isi pesanan." },
  ] },
  { id: "tagihan", judul: "Transaksi", langkah: [
    { nama: "Tagih", cari: '[aria-label="Tagih semua yang masih utang"]', buka: "tagih", teks: "Kirim tagihan lewat WhatsApp." },
    { nama: "Filter", cari: '[aria-label="Filter dan urutan"]', teks: "Tampilkan transaksi sesuai kebutuhan." },
    { nama: "Utang", kata: "^Utang$", teks: "Lihat pesanan yang belum dibayar." },
    { nama: "Lunas", kata: "^Lunas$", teks: "Lihat pesanan yang sudah dibayar." },
    { nama: "Dibatalkan", kata: "^Dibatalkan$", teks: "Lihat pesanan yang dibatalkan." },
    { nama: "Ketuk nama", cari: "[data-sorot=utang]", teks: "Lihat tagihan anak berdasarkan tanggal." },
    { nama: "Geser kiri", cari: "[data-sorot=utang]", gerak: "kiri", teks: "Tagih atau tandai pembayaran sebagai Lunas." },
    { nama: "Geser kanan", cari: "[data-sorot=utang]", gerak: "kanan", teks: "Batalkan semua pesanan anak tersebut." },
  ] },
  { id: "tagih", judul: "Transaksi, layar Tagih", ada: '[aria-label="Isi pesan"]', tutup: '[role=dialog][aria-label="Tagih"] [aria-label="Tutup"]', langkah: [
    { nama: "Isi pesan", cari: '[aria-label="Isi pesan"]', teks: "Edit pesan tagihan." },
    { nama: "Tambah", cari: '[aria-label="Tambah ke tagihan"]', teks: "Gabungkan tagihan kakak dan adik, atau tagihan lama." },
    { nama: "Salin", cari: '[aria-label="Salin pesan"]', teks: "Salin pesan tanpa mengubah status tagihan." },
    { nama: "Buka WA", kata: "^Buka WA$", teks: "Buka WhatsApp untuk mengirim tagihan." },
    { nama: "Panah kanan", cari: '[aria-label="Lewati"]', teks: "Lewati anak tanpa mengirim tagihan." },
  ] },
  { id: "panjang", judul: "Transaksi, teks tagihan terlalu panjang", ada: "[data-panjang]", langkah: [
    { nama: "Teks terlalu panjang", cari: "[data-panjang]", teks: "Salin manual, lalu tempel di WhatsApp." },
    { nama: "Salin", cari: '[aria-label="Salin pesan"], [aria-label=Tersalin]', teks: "Ketuk ini dulu untuk menyalin pesan." },
    { nama: "Buka WA", kata: "^Buka WA$", teks: "Tahan kolom ketik di WhatsApp, pilih Tempel, lalu kirim." },
  ] },
  { id: "lunaskan", judul: "Transaksi, pilih tanggal yang dibayar", ada: "[data-sorot=lunaskan]", langkah: [
    { nama: "Centang tanggal", cari: "[data-sorot=lunaskan]", teks: "Pilih tanggal yang sudah dibayar." },
    { nama: "Lunas", kata: "^Lunas Rp", teks: "Selesaikan pembayaran sesuai jumlah yang diterima." },
  ] },
  { id: "struk", judul: "Transaksi, struk satu pesanan", ada: "[data-sorot=struk]", langkah: [
    { nama: "Tandai Lunas", kata: "^Tandai Lunas$", teks: "Tandai pesanan sebagai sudah dibayar." },
    { nama: "Tagih", kata: "^Tagih$", teks: "Kirim tagihan untuk pesanan tersebut." },
    { nama: "Ubah", cari: "[data-sorot=ubah]", teks: "Ganti tanggal pesanan." },
    { nama: "Batalkan", kata: "^Batalkan$", teks: "Batalkan pesanan." },
  ] },
  { id: "strukBatal", judul: "Transaksi, struk yang dibatalkan", ada: "[data-sorot=struk-batal]", langkah: [
    { nama: "Pulihkan", kata: "^Pulihkan$", teks: "Kembalikan pesanan yang dibatalkan." },
    { nama: "Buang", kata: "^Buang$", teks: "Pindahkan ke Sampah." },
  ] },
  { id: "menu", judul: "Menu", langkah: [
    { nama: "Kalender", cari: '[aria-label="Pilih tanggal lain"]', teks: "Pilih tanggal menu." },
    { nama: "Preview PO", kata: "^Preview PO$", teks: "Lihat tampilan menu untuk orang tua." },
    { nama: "Tanda +", cari: '[aria-label="Tambah menu atau Menu Tetap"]', teks: "Tambah makanan atau atur Menu Tetap." },
    { nama: "Kelompok", cari: "[data-sorot=rel]", teks: "Atur dan filter kelompok makanan." },
    { nama: "Nama makanan", cari: "[data-sorot=menu]", teks: "Ubah nama, harga, atau ukuran." },
    { nama: "Garpu", cari: '[aria-label="Tersedia di Pre-order"]', teks: "Atur makanan yang tersedia untuk dipesan." },
    { nama: "Keranjang", cari: '[aria-label="Tersedia di Penjualan"]', teks: "Atur makanan yang muncul di Penjualan." },
  ] },
  { id: "kantin", judul: "Kantin", langkah: [
    { nama: "Ikon orang", cari: "[aria-label=Akun]", teks: "Buka data kantin, pengguna, sampah, dan panduan." },
    { nama: "Tameng", cari: '[aria-label^="Kesehatan"]', teks: "Lihat apakah ada pesanan yang perlu diperiksa." },
    { nama: "Kartu uang (ketuk)", cari: "[data-depan] > *", teks: "Lihat laporan penjualan bulan ini." },
    { nama: "Kartu uang (usap)", cari: "[data-kartu-bulan]", gerak: "kanan", usap: true, teks: "Lihat laporan bulan lainnya." },
    { nama: "Catatan", cari: '[aria-label="Buka semua catatan"]', teks: "Lihat riwayat aktivitas." },
    { nama: "Edit", kata: "^Edit$", teks: "Perbaiki nama atau kelas anak." },
    { nama: "Waktu", kata: "^Waktu$", teks: "Atur jam pengambilan pesanan." },
    { nama: "Draf WA", kata: "^Draf WA$", teks: "Atur pesan tagihan dan nomor rekening." },
    { nama: "Daftar Pesanan", kata: "^Daftar Pesanan$", buka: "daftar", teks: "Kirim pesanan hari itu ke WhatsApp untuk cadangan." },
  ] },
  { id: "daftar", judul: "Kantin, Daftar Pesanan", ada: "[data-sorot=daftar]", tutup: '[data-sorot=daftar] [aria-label="Tutup"]', langkah: [
    { nama: "Terakhir dikirim", cari: "[data-sorot=terakhir-kirim]", teks: "Lihat kapan daftar ini terakhir dikirim." },
    { nama: "Kirim", cari: "[data-sorot=kirim-wa]", teks: "Buka WhatsApp, lalu pilih penerimanya." },
  ] },
  { id: "daftarBaru", judul: "Kantin, Daftar Pesanan, ada pesanan baru", ada: "[data-sorot=tanya-baru]", langkah: [
    { nama: "Yang baru saja", kata: "^Yang baru saja$", teks: "Kirim hanya pesanan yang belum dikirim." },
    { nama: "Semua pesanan", kata: "^Semua pesanan$", teks: "Kirim ulang semua pesanan hari itu." },
  ] },
];
