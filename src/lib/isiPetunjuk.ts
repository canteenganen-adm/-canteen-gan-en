/* ISI PETUNJUK (pemilik 28-29 Des: "menjelaskan semua detail fungsi, ini buat apa, apa yang terjadi setelah diketuk").
   Tiap langkah = satu barang di layar: `nama` (tampil tebal di depan kalimat), `cari` (selektor) dan/atau `kata` (tulisan tombolnya), `teks` = buat apa + akibatnya.
   ATURAN: tombol baru / akibat yang berubah → perbarui langkahnya di sini pada commit yang sama. Kata-katanya TULISAN PEMILIK (29 Des): satu kalimat pendek baku, jangan dipanjangkan; harus sesuai kode. */
export type Langkah = { nama: string; cari?: string; kata?: string; teks: string; gerak?: "kiri" | "kanan"; /** boleh DIUSAP sungguhan (hanya barang yang tidak mengubah data) */ usap?: boolean; /** bagian simulasi: lanjut = barangnya benar-benar diketuk, keranjang asli disimpan dan tidak ada yang tercatat */ ketuk?: boolean; sim?: boolean; /** lanjut = layar ini dibuka sungguhan, dijelaskan, ditutup lagi, lalu petunjuk meneruskan di sini (id Tempat yang punya `tutup`) */ buka?: string };
/** `ada` = tanda bahwa tempat itu sedang terbuka (popup/lembar). Tanpa `ada` = tab biasa. */
export type Tempat = { id: string; judul: string; ada?: string; /** tombol tutupnya, untuk layar yang dibuka petunjuk sendiri (`buka`) */ tutup?: string;  /** halaman, bukan popup: sesudah dijelaskan, petunjuk tab di bawahnya tetap boleh jalan */ hal?: boolean; langkah: Langkah[] };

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
  /* LAYAR TERSEMBUNYI (pemilik 2 Jan: "banyak halaman terselubung, panduan harus muncul begitu dibuka"): dijelaskan sekali, saat layarnya pertama dibuka. Layar atau popup baru = tambahkan di sini. */
  { id: "poKalender", judul: "Pre-order, kalender", ada: '[aria-label="Bulan sebelumnya"]', langkah: [
    { nama: "Panah", cari: '[aria-label="Bulan berikutnya"]', teks: "Pindah ke bulan lain." },
    { nama: "Tanggal", cari: '[data-sheet] [aria-pressed=true]', teks: "Lihat pesanan di tanggal itu." },
    { nama: "Jam tutup", cari: '[data-sheet] [aria-label$="ketuk untuk mengubah"]', teks: "Atur jam pemesanan ditutup." },
    { nama: "Pindah ke", kata: "^Pindah ke ", teks: "Ganti hari yang dibuka untuk orang tua." },
  ] },
  { id: "poPindah", judul: "Pre-order, pindah hari", ada: '[data-sheet^="Pindah ke "]', langkah: [
    { nama: "Pindah dan buka", kata: "^Pindah dan buka$", teks: "Orang tua langsung bisa memesan." },
    { nama: "Pindah, tetap tutup", kata: "^Pindah, tetap tutup$", teks: "Ganti hari tanpa membuka pemesanan." },
  ] },
  { id: "poJam", judul: "Pre-order, jam tutup", ada: '[data-sheet="Jam tutup setiap hari"]', langkah: [
    { nama: "Simpan", kata: "^Simpan$", teks: "Putar angkanya, lalu simpan. Berlaku setiap hari." },
  ] },
  { id: "poLink", judul: "Pre-order, Bagikan", ada: '[data-sheet="Bagikan Link Pemesanan"]', langkah: [
    { nama: "Salin Link", kata: "^Salin Link$", teks: "Salin link untuk ditempel di mana saja." },
    { nama: "WhatsApp", kata: "^WhatsApp$", teks: "Kirim link ke grup atau orang tua." },
    { nama: "Lihat halaman orang tua", kata: "^Lihat halaman orang tua", teks: "Lihat tampilan yang dibuka orang tua." },
  ] },
  { id: "rekap", judul: "Pre-order, Rekap Masak", ada: '[role=dialog][aria-label="Rekap Masak"]', langkah: [
    { nama: "Nama menu", cari: '[role=dialog][aria-label="Rekap Masak"] [aria-expanded]', teks: "Ketuk untuk melihat siapa yang memesan." },
  ] },
  { id: "cetak", judul: "Pre-order, Cetak", ada: "#lembar-cetak-akar", langkah: [
    { nama: "Kertas", cari: '#lembar-cetak-akar [data-pilih=Kertas]', teks: "Pilih struk kecil atau kertas A4." },
    { nama: "Urutan", cari: '#lembar-cetak-akar [data-pilih=Urutan]', teks: "Urutkan menurut nama atau kelas." },
    { nama: "Cetak", kata: "^Cetak$", teks: "Kirim ke printer." },
  ] },
  { id: "jualTanya", judul: "Penjualan, pilih hari", ada: '[role=dialog][aria-label="Tanggal penjualan"]', langkah: [
    { nama: "Ya", kata: "^Ya$", teks: "Catat penjualan di tanggal ini." },
    { nama: "Tanggal lain", cari: "[data-tanggal-lain]", teks: "Pilih tanggal yang lain." },
  ] },
  { id: "filter", judul: "Transaksi, Filter", ada: '[role=dialog][aria-label="Filter dan urutan"]', langkah: [
    { nama: "Sumber", cari: '[data-sorot=filter-Sumber]', teks: "Pilih Pre-order atau Penjualan saja." },
    { nama: "Urutan", cari: '[data-sorot=filter-Urutan]', teks: "Urutkan menurut nama atau yang terbaru." },
    { nama: "Tanggal", cari: '[data-sorot=filter-Tanggal]', teks: "Tampilkan hari ini atau rentang tanggal." },
    { nama: "Belum ditagih saja", kata: "^Belum ditagih saja$", teks: "Sembunyikan yang sudah ditagih." },
  ] },
  { id: "tagihTambah", judul: "Transaksi, Tambah ke tagihan", ada: '[role=dialog][aria-label="Tambah ke tagihan"]', langkah: [
    { nama: "Centang", cari: '[role=dialog][aria-label="Tambah ke tagihan"] [role=checkbox]', teks: "Ikutkan atau lepas dari pesan ini." },
    { nama: "Nama lain", kata: "^Nama lain$", teks: "Gabungkan tagihan anak lain." },
  ] },
  { id: "menuTambah", judul: "Menu, Tambah", ada: '[role=dialog][aria-label="Tambah"]', langkah: [
    { nama: "Menu baru", kata: "^Menu baru", teks: "Tambah makanan yang belum ada." },
    { nama: "Menu Tetap", kata: "^Menu Tetap", teks: "Atur makanan yang otomatis ada setiap hari." },
    { nama: "Pakai Menu Tetap", kata: "^Pakai Menu Tetap", teks: "Masukkan Menu Tetap ke tanggal ini." },
  ] },
  { id: "menuUbah", judul: "Menu, isi makanan", ada: '[role=dialog][aria-label="Edit Menu"], [role=dialog][aria-label="Menu Baru"]', langkah: [
    { nama: "Nama", cari: '[aria-label="Nama menu"]', teks: "Tulis nama makanannya." },
    { nama: "Harga", cari: '[aria-label=Harga]', teks: "Isi harga jualnya." },
    { nama: "Tambah ukuran", kata: "^Tambah ukuran$", teks: "Isi bila harganya beda tiap ukuran." },
    { nama: "Kategori", cari: '[data-pilihan=Kategori]', teks: "Kelompok di layar Menu dan Penjualan." },
    { nama: "Halaman orang tua", cari: '[data-pilihan="Kelompok di halaman orang tua"]', teks: "Kelompok yang dilihat orang tua." },
    { nama: "Hapus", cari: '[aria-label="Hapus menu"]', teks: "Hapus makanan ini." },
    { nama: "Simpan", kata: "^Simpan$", teks: "Simpan perubahan." },
  ] },
  { id: "menuTetap", judul: "Menu, Menu Tetap", ada: '[role=dialog][aria-label="Menu Tetap"]', langkah: [
    { nama: "Cari", cari: '[aria-label="Cari menu untuk ditambahkan"]', teks: "Cari makanan yang mau ditambahkan." },
    { nama: "Centang", cari: '[role=dialog][aria-label="Menu Tetap"] [role=checkbox]', teks: "Yang dicentang otomatis ada setiap hari." },
  ] },
  { id: "menuPreview", judul: "Menu, Preview PO", ada: '[aria-label="Segarkan pratinjau menu"]', hal: true, langkah: [
    { nama: "Panci", cari: '[aria-label="Segarkan pratinjau menu"]', teks: "Ambil daftar menu yang terbaru." },
    { nama: "Buku Menu", kata: "^Buku Menu$", teks: "Kembali untuk mengatur menu." },
  ] },
  { id: "kelola", judul: "Kantin, Kelola", ada: '[role=dialog][aria-label="Kelola"]', langkah: [
    { nama: "Data Kantin", kata: "^Data Kantin", teks: "Ubah nama dan nomor WhatsApp kantin." },
    { nama: "Pengguna", kata: "^(Pengguna|Masuk sebagai)", teks: "Lihat siapa yang memakai HP ini." },
    { nama: "Sampah", kata: "^Sampah", teks: "Kembalikan pesanan yang dibuang." },
    { nama: "Panduan", kata: "^Panduan", teks: "Ulangi petunjuk ini kapan saja." },
    { nama: "Pembaruan", kata: "^Pembaruan", teks: "Lihat apa saja yang baru." },
  ] },
  { id: "data", judul: "Kantin, Data Kantin", ada: '[role=dialog][aria-label="Data Kantin"]', langkah: [
    { nama: "Nama Kantin", cari: '[aria-label="Nama Kantin"]', teks: "Nama yang dilihat orang tua." },
    { nama: "Nomor WhatsApp", cari: '[aria-label="Nomor WhatsApp kantin"]', teks: "Nomor kantin. Tersimpan sendiri." },
  ] },
  { id: "sampah", judul: "Kantin, Sampah", ada: '[data-hal="Tong Sampah"]', hal: true, langkah: [
    { nama: "Pulihkan", kata: "^Pulihkan$", teks: "Kembalikan pesanan ke Dibatalkan." },
    { nama: "Titik tiga", cari: '[aria-label^="Pilihan lain"]', teks: "Hapus selamanya." },
  ] },
  { id: "sehat", judul: "Kantin, Perlu dicek", ada: '[role=dialog][aria-label="Perlu dicek"]', langkah: [
    { nama: "Centang", cari: '[aria-label^="Sudah dicek: "]', teks: "Tandai sudah dicek." },
    { nama: "Ketuk isinya", cari: '[role=dialog][aria-label="Perlu dicek"] [aria-expanded]', teks: "Lihat masalahnya dan cara membetulkannya." },
  ] },
  { id: "rincian", judul: "Kantin, Rincian", ada: '[role=dialog][aria-label="Rincian"]', langkah: [
    { nama: "Roda tanggal", cari: '[role=dialog][aria-label=Rincian] [data-roda]', teks: "Putar untuk memilih hari, bulan, atau setahun." },
    { nama: "PDF", cari: '[aria-label="Unduh PDF"]', teks: "Laporan untuk dibaca di HP." },
    { nama: "Excel", cari: '[aria-label="Unduh Excel"]', teks: "Data lengkap untuk disimpan." },
  ] },
  { id: "bulan", judul: "Kantin, Pilih bulan", ada: '[role=dialog][aria-label="Pilih bulan"]', langkah: [
    { nama: "Tahun", kata: "^20[0-9]{2}$", teks: "Pilih tahunnya." },
    { nama: "Bulan", cari: '[role=dialog][aria-label="Pilih bulan"] button[aria-label*=" 20"]', teks: "Ketuk bulan yang mau dilihat." },
  ] },
  { id: "catatan", judul: "Kantin, Catatan", ada: '[role=dialog][aria-label="Catatan"]', langkah: [
    { nama: "Cari nama", cari: '[role=dialog][aria-label=Catatan] .kantin-cari', teks: "Cari catatan satu anak, atau pilih harinya." },
    { nama: "Siapa", cari: '[role=dialog][aria-label=Catatan] .kantin-pilih', teks: "Lihat catatan Mama, Papa, atau yang lain." },
    { nama: "Jenis", cari: '[role=dialog][aria-label=Catatan] [data-sorot=rel]', teks: "Lihat pesan, bayar, ubah, atau hapus saja." },
  ] },
  { id: "edit", judul: "Kantin, Edit", ada: '[data-hal="Edit Pesanan"]', hal: true, langkah: [
    { nama: "Cari", cari: '[placeholder="Nama atau nomor WhatsApp"]', teks: "Tulis nama anaknya, lalu ketuk pesanannya." },
  ] },
  { id: "editIsi", judul: "Kantin, Edit satu pesanan", ada: '[data-hal="Edit Pesanan isi"]', hal: true, langkah: [
    { nama: "Nama", cari: '[placeholder="Nama lengkap"]', teks: "Betulkan nama yang salah." },
    { nama: "Simpan", kata: "^Simpan$", teks: "Simpan perubahan." },
  ] },
  { id: "waktu", judul: "Kantin, Waktu", ada: '[data-hal="Waktu Ambil"]', hal: true, langkah: [
    { nama: "Daftar Kelas", kata: "^Daftar Kelas", teks: "Tambah, ubah, atau hapus kelas." },
    { nama: "Jam", cari: 'input[type=time][aria-label^="Jam "]', teks: "Atur jam pengambilan." },
    { nama: "Panah bawah", cari: '[aria-label="Atur per tingkat"]', teks: "Atur jam tiap tingkat, ganti nama, atau hapus." },
    { nama: "Tambah", cari: '[aria-label="Tambah waktu ambil"]', teks: "Tulis nama waktunya, lalu ketuk ini." },
  ] },
  { id: "kelas", judul: "Kantin, Daftar Kelas", ada: '[data-hal="Daftar Kelas"]', hal: true, langkah: [
    { nama: "Pensil", cari: '[aria-label^="Ubah "]', teks: "Ganti nama kelas." },
    { nama: "Sampah", cari: '[aria-label^="Hapus "]', teks: "Hapus kelas." },
    { nama: "Tambah", cari: '[aria-label="Tambah kelas"]', teks: "Tulis kelas baru, lalu ketuk ini." },
  ] },
  { id: "drafwa", judul: "Kantin, Draf WA", ada: "[data-sorot=draf-wa]", hal: true, langkah: [
    { nama: "Pembuka", cari: '[data-draf=Pembuka]', teks: "Ketuk tulisannya untuk mengubah. Tersimpan sendiri." },
    { nama: "Rincian", cari: '[data-sorot=draf-otomatis]', teks: "Pesanan dan total terisi sendiri." },
    { nama: "Rekening", cari: '[data-sorot=draf-rekening]', teks: "Rekening yang dikirim ke orang tua." },
    { nama: "Berita Transfer", cari: '[data-sorot=draf-berita]', teks: "Pilih yang harus ditulis saat transfer." },
  ] },
];
